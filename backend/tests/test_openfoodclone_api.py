"""Backend API tests for Open Food Clone."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL") or "https://open-food-db.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"

DEVICE_ID = f"TEST_{uuid.uuid4()}"
TEST_CONTRIB_BARCODE = f"TEST{uuid.uuid4().hex[:10]}"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    yield s
    # Cleanup: remove contributed product (direct DB not available via API, skip)


# ---------- Products ----------
class TestProducts:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"

    def test_product_by_barcode_nutella(self, session):
        r = session.get(f"{API}/products/barcode/3017620422003", timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["barcode"] == "3017620422003"
        assert "nutella" in (data.get("name") or "").lower() or data.get("name")
        # Nutriments should at least have energy or sugars
        n = data.get("nutriments") or {}
        assert any(n.get(k) is not None for k in ["energy_kcal_100g", "sugars_100g", "fat_100g"])
        assert data.get("is_user_contributed") is False

    def test_product_by_barcode_not_found(self, session):
        r = session.get(f"{API}/products/barcode/0000000000000", timeout=30)
        assert r.status_code == 404

    def test_search_products(self, session):
        r = session.get(f"{API}/products/search", params={"q": "nutella"}, timeout=30)
        assert r.status_code == 200, r.text
        items = r.json()
        assert isinstance(items, list)
        assert len(items) > 0
        assert "barcode" in items[0]
        assert "name" in items[0]

    def test_featured_products(self, session):
        r = session.get(f"{API}/products/featured", timeout=60)
        assert r.status_code == 200, r.text
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 1  # at least 1 barcode succeeds


# ---------- Favorites ----------
class TestFavorites:
    product = {
        "barcode": "3017620422003",
        "name": "Nutella",
        "brand": "Ferrero",
        "image_url": None,
        "nutriscore": "e",
        "nova_group": 4,
        "ecoscore": "d",
        "quantity": "400g",
    }

    def test_add_favorite(self, session):
        r = session.post(f"{API}/favorites", json={"device_id": DEVICE_ID, "product": self.product})
        assert r.status_code == 200, r.text
        assert r.json()["barcode"] == self.product["barcode"]

    def test_list_favorites_contains(self, session):
        r = session.get(f"{API}/favorites/{DEVICE_ID}")
        assert r.status_code == 200
        items = r.json()
        assert any(it["barcode"] == self.product["barcode"] for it in items)

    def test_delete_favorite(self, session):
        r = session.delete(f"{API}/favorites/{DEVICE_ID}/{self.product['barcode']}")
        assert r.status_code == 200
        assert r.json()["deleted"] >= 1
        # Verify removal
        r2 = session.get(f"{API}/favorites/{DEVICE_ID}")
        assert all(it["barcode"] != self.product["barcode"] for it in r2.json())


# ---------- History ----------
class TestHistory:
    product = {
        "barcode": "5449000000996",
        "name": "Coca-Cola",
        "brand": "Coca-Cola",
        "nutriscore": "e",
    }

    def test_add_history(self, session):
        r = session.post(f"{API}/history", json={"device_id": DEVICE_ID, "product": self.product})
        assert r.status_code == 200, r.text

    def test_list_history_contains(self, session):
        r = session.get(f"{API}/history/{DEVICE_ID}")
        assert r.status_code == 200
        items = r.json()
        assert any(it["barcode"] == self.product["barcode"] for it in items)

    def test_clear_history(self, session):
        r = session.delete(f"{API}/history/{DEVICE_ID}")
        assert r.status_code == 200
        r2 = session.get(f"{API}/history/{DEVICE_ID}")
        assert r2.json() == []


# ---------- Contribute ----------
class TestContribute:
    def test_contribute_and_retrieve(self, session):
        payload = {
            "barcode": TEST_CONTRIB_BARCODE,
            "name": "TEST Contributed Bar",
            "brand": "TEST Brand",
            "ingredients_text": "oats, honey, cocoa",
            "quantity": "50g",
            "categories": ["snacks", "bars"],
        }
        r = session.post(f"{API}/contribute", json=payload)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["is_user_contributed"] is True
        assert body["barcode"] == TEST_CONTRIB_BARCODE

        # Retrieve via barcode endpoint
        r2 = session.get(f"{API}/products/barcode/{TEST_CONTRIB_BARCODE}")
        assert r2.status_code == 200, r2.text
        detail = r2.json()
        assert detail["is_user_contributed"] is True
        assert detail["name"] == payload["name"]
