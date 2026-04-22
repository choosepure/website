from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

OFF_BASE = "https://world.openfoodfacts.org"
OFF_SEARCH_BASE = "https://search.openfoodfacts.org"
USER_AGENT = "OpenFoodClone/1.0 (contact: dev@example.com)"


# ---------- Models ----------
class ProductSummary(BaseModel):
    barcode: str
    name: str
    brand: Optional[str] = None
    image_url: Optional[str] = None
    nutriscore: Optional[str] = None  # a-e
    nova_group: Optional[int] = None
    ecoscore: Optional[str] = None
    quantity: Optional[str] = None


class Nutriments(BaseModel):
    energy_kcal_100g: Optional[float] = None
    fat_100g: Optional[float] = None
    saturated_fat_100g: Optional[float] = None
    carbohydrates_100g: Optional[float] = None
    sugars_100g: Optional[float] = None
    fiber_100g: Optional[float] = None
    proteins_100g: Optional[float] = None
    salt_100g: Optional[float] = None
    sodium_100g: Optional[float] = None


class ProductDetail(BaseModel):
    barcode: str
    name: str
    brand: Optional[str] = None
    image_url: Optional[str] = None
    image_front_url: Optional[str] = None
    image_ingredients_url: Optional[str] = None
    image_nutrition_url: Optional[str] = None
    nutriscore: Optional[str] = None
    nova_group: Optional[int] = None
    ecoscore: Optional[str] = None
    quantity: Optional[str] = None
    categories: List[str] = []
    ingredients_text: Optional[str] = None
    allergens: List[str] = []
    labels: List[str] = []
    packaging: Optional[str] = None
    countries: List[str] = []
    stores: Optional[str] = None
    nutriments: Nutriments = Field(default_factory=Nutriments)
    serving_size: Optional[str] = None
    is_user_contributed: bool = False


class FavoriteCreate(BaseModel):
    device_id: str
    product: ProductSummary


class HistoryCreate(BaseModel):
    device_id: str
    product: ProductSummary


class ContributedProduct(BaseModel):
    barcode: str
    name: str
    brand: Optional[str] = None
    image_url: Optional[str] = None  # base64 data URI or plain URL
    ingredients_text: Optional[str] = None
    quantity: Optional[str] = None
    categories: List[str] = []


# ---------- Helpers ----------
def _clean_list(s: Optional[str]) -> List[str]:
    if not s:
        return []
    return [x.strip() for x in s.replace(",", "|").split("|") if x.strip()]


def _strip_lang(tag: str) -> str:
    # e.g. "en:milk" -> "milk"
    if ":" in tag:
        return tag.split(":", 1)[1].replace("-", " ")
    return tag.replace("-", " ")


def _to_summary(p: Dict[str, Any]) -> ProductSummary:
    return ProductSummary(
        barcode=str(p.get("code") or p.get("_id") or ""),
        name=p.get("product_name") or p.get("product_name_en") or "Unknown product",
        brand=(p.get("brands") or "").split(",")[0].strip() or None,
        image_url=p.get("image_front_small_url") or p.get("image_small_url") or p.get("image_url"),
        nutriscore=(p.get("nutriscore_grade") or p.get("nutrition_grades") or "").lower() or None,
        nova_group=int(p["nova_group"]) if p.get("nova_group") not in (None, "", "unknown") and str(p.get("nova_group")).isdigit() else None,
        ecoscore=(p.get("ecoscore_grade") or p.get("environmental_score_grade") or "").lower() or None,
        quantity=p.get("quantity") or None,
    )


def _to_detail(p: Dict[str, Any]) -> ProductDetail:
    nutriments = p.get("nutriments") or {}
    n = Nutriments(
        energy_kcal_100g=nutriments.get("energy-kcal_100g") or nutriments.get("energy_100g"),
        fat_100g=nutriments.get("fat_100g"),
        saturated_fat_100g=nutriments.get("saturated-fat_100g"),
        carbohydrates_100g=nutriments.get("carbohydrates_100g"),
        sugars_100g=nutriments.get("sugars_100g"),
        fiber_100g=nutriments.get("fiber_100g"),
        proteins_100g=nutriments.get("proteins_100g"),
        salt_100g=nutriments.get("salt_100g"),
        sodium_100g=nutriments.get("sodium_100g"),
    )
    allergens_tags = p.get("allergens_tags") or []
    labels_tags = p.get("labels_tags") or []
    categories_tags = p.get("categories_tags") or []
    countries_tags = p.get("countries_tags") or []

    return ProductDetail(
        barcode=str(p.get("code") or p.get("_id") or ""),
        name=p.get("product_name") or p.get("product_name_en") or "Unknown product",
        brand=(p.get("brands") or "").split(",")[0].strip() or None,
        image_url=p.get("image_front_url") or p.get("image_url"),
        image_front_url=p.get("image_front_url"),
        image_ingredients_url=p.get("image_ingredients_url"),
        image_nutrition_url=p.get("image_nutrition_url"),
        nutriscore=(p.get("nutriscore_grade") or p.get("nutrition_grades") or "").lower() or None,
        nova_group=int(p["nova_group"]) if p.get("nova_group") not in (None, "", "unknown") and str(p.get("nova_group")).isdigit() else None,
        ecoscore=(p.get("ecoscore_grade") or p.get("environmental_score_grade") or "").lower() or None,
        quantity=p.get("quantity") or None,
        categories=[_strip_lang(t) for t in categories_tags[:8]],
        ingredients_text=p.get("ingredients_text") or p.get("ingredients_text_en"),
        allergens=[_strip_lang(t) for t in allergens_tags],
        labels=[_strip_lang(t) for t in labels_tags[:8]],
        packaging=p.get("packaging") or None,
        countries=[_strip_lang(t) for t in countries_tags[:5]],
        stores=p.get("stores") or None,
        nutriments=n,
        serving_size=p.get("serving_size") or None,
        is_user_contributed=False,
    )


async def _off_get(url: str, params: Optional[dict] = None) -> Dict[str, Any]:
    headers = {"User-Agent": USER_AGENT}
    async with httpx.AsyncClient(timeout=20.0) as hc:
        r = await hc.get(url, params=params, headers=headers)
        r.raise_for_status()
        return r.json()


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "Open Food Clone API", "status": "ok"}


@api_router.get("/products/barcode/{barcode}", response_model=ProductDetail)
async def get_product_by_barcode(barcode: str):
    # Check user-contributed first
    contributed = await db.contributed.find_one({"barcode": barcode}, {"_id": 0})
    if contributed:
        detail = ProductDetail(
            barcode=contributed["barcode"],
            name=contributed.get("name") or "Unknown",
            brand=contributed.get("brand"),
            image_url=contributed.get("image_url"),
            ingredients_text=contributed.get("ingredients_text"),
            quantity=contributed.get("quantity"),
            categories=contributed.get("categories", []),
            is_user_contributed=True,
        )
        return detail

    try:
        data = await _off_get(f"{OFF_BASE}/api/v2/product/{barcode}.json")
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Open Food Facts error: {e}")

    if data.get("status") != 1 or not data.get("product"):
        raise HTTPException(status_code=404, detail="Product not found")

    detail = _to_detail(data["product"])
    # Cache
    await db.cache.update_one(
        {"barcode": detail.barcode},
        {"$set": {**detail.dict(), "cached_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return detail


@api_router.get("/products/search", response_model=List[ProductSummary])
async def search_products(q: str = Query(..., min_length=1), page: int = 1, page_size: int = 20):
    try:
        data = await _off_get(
            f"{OFF_SEARCH_BASE}/search",
            params={
                "q": q,
                "page": page,
                "page_size": page_size,
                "fields": "code,product_name,brands,image_front_small_url,image_small_url,image_url,nutriscore_grade,nutrition_grades,nova_group,ecoscore_grade,environmental_score_grade,quantity",
            },
        )
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Open Food Facts error: {e}")

    hits = data.get("hits", []) or data.get("products", [])
    results: List[ProductSummary] = []
    for p in hits:
        # search-a-licious returns brands as list
        if isinstance(p.get("brands"), list):
            p["brands"] = ",".join(p["brands"])
        if p.get("product_name") or p.get("code"):
            results.append(_to_summary(p))
    return results


@api_router.get("/products/featured", response_model=List[ProductSummary])
async def featured_products():
    # Try cache first (1 hour TTL)
    cache_doc = await db.featured_cache.find_one({"_id": "featured"}, {"_id": 0})
    if cache_doc:
        cached_at = cache_doc.get("cached_at", 0)
        if (datetime.now(timezone.utc).timestamp() - cached_at) < 3600:
            return [ProductSummary(**p) for p in cache_doc.get("items", [])]

    barcodes = [
        "3017620422003",  # Nutella
        "5449000000996",  # Coca-Cola
        "3263859883713",  # Evian
        "8076809513753",  # Barilla
        "80135463",        # Kit Kat (EAN-8)
        "3168930010265",  # President butter
        "7613035833852",  # Nesquik
        "3228857000852",  # Harrys bread
    ]
    results: List[ProductSummary] = []
    async with httpx.AsyncClient(timeout=15.0, headers={"User-Agent": USER_AGENT}) as hc:
        for bc in barcodes:
            try:
                r = await hc.get(f"{OFF_BASE}/api/v2/product/{bc}.json")
                if r.status_code != 200:
                    continue
                j = r.json()
                if j.get("status") == 1 and j.get("product"):
                    results.append(_to_summary(j["product"]))
            except Exception:
                continue
    if results:
        await db.featured_cache.update_one(
            {"_id": "featured"},
            {"$set": {"items": [r.dict() for r in results], "cached_at": datetime.now(timezone.utc).timestamp()}},
            upsert=True,
        )
    return results


# ---------- Favorites ----------
@api_router.post("/favorites", response_model=ProductSummary)
async def add_favorite(payload: FavoriteCreate):
    doc = {
        "device_id": payload.device_id,
        "barcode": payload.product.barcode,
        "product": payload.product.dict(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.favorites.update_one(
        {"device_id": payload.device_id, "barcode": payload.product.barcode},
        {"$set": doc},
        upsert=True,
    )
    return payload.product


@api_router.delete("/favorites/{device_id}/{barcode}")
async def remove_favorite(device_id: str, barcode: str):
    res = await db.favorites.delete_one({"device_id": device_id, "barcode": barcode})
    return {"deleted": res.deleted_count}


@api_router.get("/favorites/{device_id}", response_model=List[ProductSummary])
async def list_favorites(device_id: str):
    cur = db.favorites.find({"device_id": device_id}, {"_id": 0}).sort("created_at", -1)
    items = await cur.to_list(500)
    return [ProductSummary(**x["product"]) for x in items]


# ---------- History ----------
@api_router.post("/history", response_model=ProductSummary)
async def add_history(payload: HistoryCreate):
    doc = {
        "device_id": payload.device_id,
        "barcode": payload.product.barcode,
        "product": payload.product.dict(),
        "scanned_at": datetime.now(timezone.utc).isoformat(),
    }
    # Upsert: move to top (update scanned_at)
    await db.history.update_one(
        {"device_id": payload.device_id, "barcode": payload.product.barcode},
        {"$set": doc},
        upsert=True,
    )
    return payload.product


@api_router.get("/history/{device_id}", response_model=List[ProductSummary])
async def list_history(device_id: str):
    cur = db.history.find({"device_id": device_id}, {"_id": 0}).sort("scanned_at", -1)
    items = await cur.to_list(200)
    return [ProductSummary(**x["product"]) for x in items]


@api_router.delete("/history/{device_id}")
async def clear_history(device_id: str):
    res = await db.history.delete_many({"device_id": device_id})
    return {"deleted": res.deleted_count}


# ---------- Contribute ----------
@api_router.post("/contribute", response_model=ProductDetail)
async def contribute_product(payload: ContributedProduct):
    doc = payload.dict()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.contributed.update_one(
        {"barcode": payload.barcode},
        {"$set": doc},
        upsert=True,
    )
    return ProductDetail(
        barcode=payload.barcode,
        name=payload.name,
        brand=payload.brand,
        image_url=payload.image_url,
        ingredients_text=payload.ingredients_text,
        quantity=payload.quantity,
        categories=payload.categories,
        is_user_contributed=True,
    )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
