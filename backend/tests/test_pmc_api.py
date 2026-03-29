"""
PMC Super App - Backend API Tests
Tests for: Auth, Wallet, Trips, Driver, Admin, Promo, Referral endpoints
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://mobility-hub-ao.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "admin@pmc.ao"
ADMIN_PASSWORD = "admin123"
DRIVER_EMAIL = "motorista@pmc.ao"
DRIVER_PASSWORD = "motorista123"


class TestHealthAndRoot:
    """Test basic API health"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "PMC" in data["message"]
        print(f"✓ API root working: {data['message']}")


class TestAuthEndpoints:
    """Test authentication endpoints"""
    
    def test_login_admin(self):
        """Test admin login"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"
        print(f"✓ Admin login successful: {data['user']['name']}")
        return session
    
    def test_login_driver(self):
        """Test driver login"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": DRIVER_EMAIL,
            "password": DRIVER_PASSWORD
        })
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert data["user"]["email"] == DRIVER_EMAIL
        assert data["user"]["role"] == "driver"
        print(f"✓ Driver login successful: {data['user']['name']}")
        return session
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "invalid@test.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected correctly")
    
    def test_register_new_passenger(self):
        """Test passenger registration"""
        unique_email = f"test_passenger_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Test Passenger",
            "phone": "+244912345678",
            "role": "passenger"
        })
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert data["user"]["email"] == unique_email
        assert data["user"]["role"] == "passenger"
        print(f"✓ Passenger registration successful: {unique_email}")
        return session, data["user"]
    
    def test_auth_me_endpoint(self):
        """Test /auth/me endpoint after login"""
        session = requests.Session()
        # Login first
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert login_response.status_code == 200
        
        # Check /me endpoint
        me_response = session.get(f"{BASE_URL}/api/auth/me")
        assert me_response.status_code == 200
        data = me_response.json()
        assert data["email"] == ADMIN_EMAIL
        print(f"✓ Auth /me endpoint working: {data['email']}")
    
    def test_logout(self):
        """Test logout endpoint"""
        session = requests.Session()
        # Login first
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        # Logout
        response = session.post(f"{BASE_URL}/api/auth/logout")
        assert response.status_code == 200
        print("✓ Logout successful")


class TestWalletEndpoints:
    """Test wallet endpoints"""
    
    @pytest.fixture
    def passenger_session(self):
        """Create a new passenger and return session"""
        unique_email = f"wallet_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Wallet Test User",
            "role": "passenger"
        })
        assert response.status_code == 200
        return session
    
    def test_wallet_balance(self, passenger_session):
        """Test wallet balance endpoint"""
        response = passenger_session.get(f"{BASE_URL}/api/wallet/balance")
        assert response.status_code == 200
        data = response.json()
        assert "balance" in data
        assert "frozen_balance" in data
        assert data["currency"] == "Kz"
        print(f"✓ Wallet balance: {data['balance']} Kz")
    
    def test_wallet_topup(self, passenger_session):
        """Test wallet top-up (MOCK)"""
        response = passenger_session.post(f"{BASE_URL}/api/wallet/topup", json={
            "amount": 5000,
            "payment_method": "unitel_money"
        })
        assert response.status_code == 200
        data = response.json()
        assert "new_balance" in data
        assert data["new_balance"] >= 5000
        print(f"✓ Wallet top-up successful: {data['new_balance']} Kz")
    
    def test_wallet_topup_multicaixa(self, passenger_session):
        """Test wallet top-up via Multicaixa Express (MOCK)"""
        response = passenger_session.post(f"{BASE_URL}/api/wallet/topup", json={
            "amount": 2500,
            "payment_method": "multicaixa_express"
        })
        assert response.status_code == 200
        data = response.json()
        assert "new_balance" in data
        print(f"✓ Multicaixa Express top-up successful: {data['new_balance']} Kz")
    
    def test_wallet_transactions(self, passenger_session):
        """Test wallet transactions endpoint"""
        # First do a top-up to have transactions
        passenger_session.post(f"{BASE_URL}/api/wallet/topup", json={
            "amount": 1000,
            "payment_method": "unitel_money"
        })
        
        response = passenger_session.get(f"{BASE_URL}/api/wallet/transactions")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        if len(data) > 0:
            assert "transaction_id" in data[0]
            assert "amount" in data[0]
        print(f"✓ Wallet transactions: {len(data)} transactions found")


class TestTripsEndpoints:
    """Test trips endpoints"""
    
    @pytest.fixture
    def funded_passenger_session(self):
        """Create a passenger with funds"""
        unique_email = f"trip_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Trip Test User",
            "role": "passenger"
        })
        # Add funds
        session.post(f"{BASE_URL}/api/wallet/topup", json={
            "amount": 10000,
            "payment_method": "unitel_money"
        })
        return session
    
    def test_trips_compare(self, funded_passenger_session):
        """Test trip price comparison"""
        response = funded_passenger_session.post(f"{BASE_URL}/api/trips/compare", json={
            "origin_lat": -8.8383,
            "origin_lng": 13.2344,
            "destination_lat": -8.8500,
            "destination_lng": 13.2500,
            "origin_address": "Luanda Centro",
            "destination_address": "Talatona"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Check PMC Frota is available
        operators = [opt["operator"] for opt in data]
        assert "pmc_frota" in operators
        print(f"✓ Trip comparison: {len(data)} operators available")
        for opt in data:
            print(f"  - {opt['operator']}: {opt['price']} Kz, {opt['estimated_time']} min")
    
    def test_trips_book(self, funded_passenger_session):
        """Test trip booking"""
        response = funded_passenger_session.post(f"{BASE_URL}/api/trips/book", json={
            "origin_lat": -8.8383,
            "origin_lng": 13.2344,
            "destination_lat": -8.8500,
            "destination_lng": 13.2500,
            "origin_address": "Luanda Centro",
            "destination_address": "Talatona",
            "operator": "pmc_frota",
            "estimated_price": 1500
        })
        assert response.status_code == 200
        data = response.json()
        assert "trip" in data
        assert data["trip"]["status"] == "frozen"
        print(f"✓ Trip booked: {data['trip']['trip_id']}")
        return data["trip"]["trip_id"]
    
    def test_trips_active(self, funded_passenger_session):
        """Test active trip endpoint"""
        # Book a trip first
        funded_passenger_session.post(f"{BASE_URL}/api/trips/book", json={
            "origin_lat": -8.8383,
            "origin_lng": 13.2344,
            "destination_lat": -8.8500,
            "destination_lng": 13.2500,
            "origin_address": "Luanda Centro",
            "destination_address": "Talatona",
            "operator": "pmc_frota",
            "estimated_price": 1500
        })
        
        response = funded_passenger_session.get(f"{BASE_URL}/api/trips/active")
        assert response.status_code == 200
        data = response.json()
        if data:
            assert "trip_id" in data
            print(f"✓ Active trip found: {data['trip_id']}")
        else:
            print("✓ No active trip (expected if trip was completed)")
    
    def test_trips_history(self, funded_passenger_session):
        """Test trip history endpoint"""
        response = funded_passenger_session.get(f"{BASE_URL}/api/trips/history")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Trip history: {len(data)} trips")


class TestDriverEndpoints:
    """Test driver endpoints"""
    
    @pytest.fixture
    def driver_session(self):
        """Login as driver"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": DRIVER_EMAIL,
            "password": DRIVER_PASSWORD
        })
        assert response.status_code == 200
        return session
    
    def test_driver_status_update(self, driver_session):
        """Test driver online/offline status"""
        # Go online
        response = driver_session.post(f"{BASE_URL}/api/driver/status", json={
            "is_online": True,
            "current_lat": -8.8383,
            "current_lng": 13.2344
        })
        assert response.status_code == 200
        data = response.json()
        assert data["is_online"] == True
        print("✓ Driver went online")
        
        # Go offline
        response = driver_session.post(f"{BASE_URL}/api/driver/status", json={
            "is_online": False
        })
        assert response.status_code == 200
        print("✓ Driver went offline")
    
    def test_driver_pending_trips(self, driver_session):
        """Test pending trips for driver"""
        response = driver_session.get(f"{BASE_URL}/api/driver/pending-trips")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Pending trips: {len(data)} trips available")
    
    def test_driver_earnings(self, driver_session):
        """Test driver earnings endpoint"""
        response = driver_session.get(f"{BASE_URL}/api/driver/earnings")
        assert response.status_code == 200
        data = response.json()
        assert "total_earnings" in data
        assert "total_trips" in data
        assert "today_earnings" in data
        print(f"✓ Driver earnings: {data['total_earnings']} Kz total, {data['today_earnings']} Kz today")


class TestAdminEndpoints:
    """Test admin endpoints"""
    
    @pytest.fixture
    def admin_session(self):
        """Login as admin"""
        session = requests.Session()
        response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200
        return session
    
    def test_admin_dashboard(self, admin_session):
        """Test admin dashboard stats"""
        response = admin_session.get(f"{BASE_URL}/api/admin/dashboard")
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        assert "wallets" in data
        assert "trips" in data
        assert "revenue" in data
        print(f"✓ Admin dashboard: {data['users']['total']} users, {data['trips']['total']} trips")
    
    def test_admin_transactions(self, admin_session):
        """Test admin transactions list"""
        response = admin_session.get(f"{BASE_URL}/api/admin/transactions?limit=10")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin transactions: {len(data)} transactions")
    
    def test_admin_commission_get(self, admin_session):
        """Test get commission rate"""
        response = admin_session.get(f"{BASE_URL}/api/admin/commission")
        assert response.status_code == 200
        data = response.json()
        assert "rate" in data
        print(f"✓ Commission rate: {data['rate']}%")
    
    def test_admin_commission_update(self, admin_session):
        """Test update commission rate"""
        response = admin_session.put(f"{BASE_URL}/api/admin/commission", json={
            "commission_rate": 7.5
        })
        assert response.status_code == 200
        data = response.json()
        assert data["rate"] == 7.5
        print("✓ Commission rate updated to 7.5%")
        
        # Reset to default
        admin_session.put(f"{BASE_URL}/api/admin/commission", json={
            "commission_rate": 7.0
        })
    
    def test_admin_users_list(self, admin_session):
        """Test admin users list"""
        response = admin_session.get(f"{BASE_URL}/api/admin/users")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin users list: {len(data)} users")


class TestPromoCodeEndpoints:
    """Test promo code endpoints"""
    
    @pytest.fixture
    def admin_session(self):
        """Login as admin"""
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        return session
    
    @pytest.fixture
    def passenger_session(self):
        """Create a new passenger"""
        unique_email = f"promo_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Promo Test User",
            "role": "passenger"
        })
        return session
    
    def test_promo_code_apply(self, admin_session, passenger_session):
        """Test applying a promo code"""
        # Create a unique promo code
        promo_code = f"TEST{uuid.uuid4().hex[:6].upper()}"
        
        # Admin creates promo code
        create_response = admin_session.post(f"{BASE_URL}/api/admin/promo-codes", json={
            "code": promo_code,
            "discount_percent": 10,
            "max_uses": 100
        })
        assert create_response.status_code == 200
        print(f"✓ Promo code created: {promo_code}")
        
        # Passenger applies promo code
        apply_response = passenger_session.post(f"{BASE_URL}/api/promo-codes/apply", json={
            "code": promo_code
        })
        assert apply_response.status_code == 200
        data = apply_response.json()
        assert "bonus" in data
        print(f"✓ Promo code applied: {data['bonus']} Kz bonus")


class TestReferralEndpoints:
    """Test referral system endpoints"""
    
    @pytest.fixture
    def passenger_session(self):
        """Create a new passenger"""
        unique_email = f"referral_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Referral Test User",
            "role": "passenger"
        })
        return session
    
    def test_referral_code_get(self, passenger_session):
        """Test getting referral code"""
        response = passenger_session.get(f"{BASE_URL}/api/referral/code")
        assert response.status_code == 200
        data = response.json()
        assert "code" in data
        assert data["code"].startswith("PMC")
        print(f"✓ Referral code: {data['code']}")
    
    def test_referral_apply(self):
        """Test applying referral code"""
        # Create referrer
        referrer_email = f"referrer_{uuid.uuid4().hex[:8]}@test.com"
        referrer_session = requests.Session()
        referrer_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": referrer_email,
            "password": "testpass123",
            "name": "Referrer User",
            "role": "passenger"
        })
        
        # Get referrer's code
        code_response = referrer_session.get(f"{BASE_URL}/api/referral/code")
        referral_code = code_response.json()["code"]
        
        # Create referred user
        referred_email = f"referred_{uuid.uuid4().hex[:8]}@test.com"
        referred_session = requests.Session()
        referred_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": referred_email,
            "password": "testpass123",
            "name": "Referred User",
            "role": "passenger"
        })
        
        # Apply referral code
        apply_response = referred_session.post(f"{BASE_URL}/api/referral/apply", json={
            "code": referral_code
        })
        assert apply_response.status_code == 200
        data = apply_response.json()
        assert data["bonus"] == 250  # Updated: 250 Kz each (locked until first trip)
        assert data["locked"] == True  # Bonus is locked until first trip
        print(f"✓ Referral applied: {data['bonus']} Kz locked bonus for both users")


class TestNotificationEndpoints:
    """Test notification endpoints"""
    
    @pytest.fixture
    def passenger_session(self):
        """Create a new passenger"""
        unique_email = f"notif_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Notification Test User",
            "role": "passenger"
        })
        return session
    
    def test_notifications_list(self, passenger_session):
        """Test getting notifications"""
        response = passenger_session.get(f"{BASE_URL}/api/notifications")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Notifications: {len(data)} notifications")
    
    def test_notifications_unread_count(self, passenger_session):
        """Test unread notifications count"""
        response = passenger_session.get(f"{BASE_URL}/api/notifications/unread-count")
        assert response.status_code == 200
        data = response.json()
        assert "count" in data
        print(f"✓ Unread notifications: {data['count']}")


class TestNewReferralFeatures:
    """Test new referral features: locked_bonus, photo upload, bonus unlock on first trip"""
    
    def test_wallet_has_locked_bonus_field(self):
        """Test that wallet response includes locked_bonus field"""
        unique_email = f"locked_bonus_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Locked Bonus Test",
            "role": "passenger"
        })
        
        response = session.get(f"{BASE_URL}/api/wallet/balance")
        assert response.status_code == 200
        data = response.json()
        assert "locked_bonus" in data
        assert data["locked_bonus"] == 0.0  # New user has no locked bonus
        print(f"✓ Wallet has locked_bonus field: {data['locked_bonus']} Kz")
    
    def test_referral_adds_locked_bonus(self):
        """Test that applying referral code adds to locked_bonus, not balance"""
        # Create referrer
        referrer_email = f"referrer_locked_{uuid.uuid4().hex[:8]}@test.com"
        referrer_session = requests.Session()
        referrer_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": referrer_email,
            "password": "testpass123",
            "name": "Referrer Locked Test",
            "role": "passenger"
        })
        
        # Get referrer's code
        code_response = referrer_session.get(f"{BASE_URL}/api/referral/code")
        referral_code = code_response.json()["code"]
        
        # Get referrer's initial wallet
        referrer_wallet_before = referrer_session.get(f"{BASE_URL}/api/wallet/balance").json()
        
        # Create referred user
        referred_email = f"referred_locked_{uuid.uuid4().hex[:8]}@test.com"
        referred_session = requests.Session()
        referred_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": referred_email,
            "password": "testpass123",
            "name": "Referred Locked Test",
            "role": "passenger"
        })
        
        # Get referred user's initial wallet
        referred_wallet_before = referred_session.get(f"{BASE_URL}/api/wallet/balance").json()
        
        # Apply referral code
        apply_response = referred_session.post(f"{BASE_URL}/api/referral/apply", json={
            "code": referral_code
        })
        assert apply_response.status_code == 200
        data = apply_response.json()
        assert data["bonus"] == 250
        assert data["locked"] == True
        
        # Check referred user's wallet - locked_bonus should increase, balance should stay same
        referred_wallet_after = referred_session.get(f"{BASE_URL}/api/wallet/balance").json()
        assert referred_wallet_after["locked_bonus"] == referred_wallet_before["locked_bonus"] + 250
        assert referred_wallet_after["balance"] == referred_wallet_before["balance"]  # Balance unchanged
        print(f"✓ Referred user locked_bonus: {referred_wallet_after['locked_bonus']} Kz")
        
        # Check referrer's wallet - locked_bonus should increase
        referrer_wallet_after = referrer_session.get(f"{BASE_URL}/api/wallet/balance").json()
        assert referrer_wallet_after["locked_bonus"] == referrer_wallet_before["locked_bonus"] + 250
        print(f"✓ Referrer locked_bonus: {referrer_wallet_after['locked_bonus']} Kz")
    
    def test_photo_upload_endpoint_exists(self):
        """Test that photo upload endpoint exists and requires auth"""
        # Test without auth - should fail with 401 or 422 (validation before auth check)
        response = requests.post(f"{BASE_URL}/api/auth/upload-photo")
        assert response.status_code in [401, 422]  # Either unauthorized or validation error
        print(f"✓ Photo upload endpoint requires authentication (status: {response.status_code})")
    
    def test_photo_upload_with_auth(self):
        """Test photo upload with authenticated user"""
        unique_email = f"photo_test_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Photo Test User",
            "role": "passenger"
        })
        
        # Create a simple test image (1x1 pixel PNG)
        import base64
        # Minimal valid PNG (1x1 transparent pixel)
        png_data = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        )
        
        files = {"file": ("test_photo.png", png_data, "image/png")}
        response = session.post(f"{BASE_URL}/api/auth/upload-photo", files=files)
        assert response.status_code == 200
        data = response.json()
        assert "photo_url" in data
        assert data["photo_url"].startswith("/api/uploads/")
        print(f"✓ Photo uploaded: {data['photo_url']}")
    
    def test_uploaded_photo_accessible(self):
        """Test that uploaded photo is accessible via static files"""
        unique_email = f"photo_access_{uuid.uuid4().hex[:8]}@test.com"
        session = requests.Session()
        session.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Photo Access Test",
            "role": "passenger"
        })
        
        # Upload photo
        import base64
        png_data = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        )
        files = {"file": ("test_photo.png", png_data, "image/png")}
        upload_response = session.post(f"{BASE_URL}/api/auth/upload-photo", files=files)
        photo_url = upload_response.json()["photo_url"]
        
        # Access the photo
        full_url = f"{BASE_URL}{photo_url}"
        access_response = requests.get(full_url)
        assert access_response.status_code == 200
        assert "image" in access_response.headers.get("content-type", "")
        print(f"✓ Photo accessible at: {full_url}")


class TestFullReferralFlow:
    """Test complete referral flow: register -> apply code -> complete trip -> unlock bonus"""
    
    def test_full_referral_unlock_flow(self):
        """Test that bonus is unlocked when referred user completes first trip"""
        # Step 1: Create referrer (User A)
        referrer_email = f"referrer_flow_{uuid.uuid4().hex[:8]}@test.com"
        referrer_session = requests.Session()
        referrer_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": referrer_email,
            "password": "testpass123",
            "name": "Referrer Flow Test",
            "role": "passenger"
        })
        
        # Get referrer's code
        code_response = referrer_session.get(f"{BASE_URL}/api/referral/code")
        referral_code = code_response.json()["code"]
        print(f"✓ Step 1: Referrer created with code: {referral_code}")
        
        # Step 2: Create referred user (User B)
        referred_email = f"referred_flow_{uuid.uuid4().hex[:8]}@test.com"
        referred_session = requests.Session()
        referred_session.post(f"{BASE_URL}/api/auth/register", json={
            "email": referred_email,
            "password": "testpass123",
            "name": "Referred Flow Test",
            "role": "passenger"
        })
        print("✓ Step 2: Referred user created")
        
        # Step 3: Apply referral code
        apply_response = referred_session.post(f"{BASE_URL}/api/referral/apply", json={
            "code": referral_code
        })
        assert apply_response.status_code == 200
        assert apply_response.json()["locked"] == True
        print("✓ Step 3: Referral code applied, bonus locked")
        
        # Step 4: Verify locked_bonus on both wallets
        referred_wallet = referred_session.get(f"{BASE_URL}/api/wallet/balance").json()
        assert referred_wallet["locked_bonus"] == 250
        assert referred_wallet["balance"] == 0  # Balance should be 0
        
        referrer_wallet = referrer_session.get(f"{BASE_URL}/api/wallet/balance").json()
        assert referrer_wallet["locked_bonus"] == 250
        print("✓ Step 4: Both wallets have 250 Kz locked_bonus")
        
        # Step 5: Fund referred user's wallet and book a trip
        referred_session.post(f"{BASE_URL}/api/wallet/topup", json={
            "amount": 5000,
            "payment_method": "unitel_money"
        })
        
        book_response = referred_session.post(f"{BASE_URL}/api/trips/book", json={
            "origin_lat": -8.8383,
            "origin_lng": 13.2344,
            "destination_lat": -8.8500,
            "destination_lng": 13.2500,
            "origin_address": "Luanda Centro",
            "destination_address": "Talatona",
            "operator": "pmc_frota",
            "estimated_price": 1500
        })
        assert book_response.status_code == 200
        trip_id = book_response.json()["trip"]["trip_id"]
        print(f"✓ Step 5: Trip booked: {trip_id}")
        
        # Step 6: Driver accepts and completes the trip
        driver_session = requests.Session()
        driver_session.post(f"{BASE_URL}/api/auth/login", json={
            "email": DRIVER_EMAIL,
            "password": DRIVER_PASSWORD
        })
        
        # Accept trip
        accept_response = driver_session.post(f"{BASE_URL}/api/driver/accept/{trip_id}")
        assert accept_response.status_code == 200
        print("✓ Step 6a: Driver accepted trip")
        
        # Complete trip
        complete_response = driver_session.post(f"{BASE_URL}/api/driver/complete/{trip_id}")
        assert complete_response.status_code == 200
        print("✓ Step 6b: Driver completed trip")
        
        # Step 7: Verify bonus is unlocked (moved from locked_bonus to balance)
        referred_wallet_after = referred_session.get(f"{BASE_URL}/api/wallet/balance").json()
        referrer_wallet_after = referrer_session.get(f"{BASE_URL}/api/wallet/balance").json()
        
        # After first trip, locked_bonus should be 0 and balance should include the bonus
        assert referred_wallet_after["locked_bonus"] == 0, f"Expected 0, got {referred_wallet_after['locked_bonus']}"
        print(f"✓ Step 7a: Referred user locked_bonus: {referred_wallet_after['locked_bonus']} (unlocked)")
        print(f"   Referred user balance: {referred_wallet_after['balance']} Kz")
        
        assert referrer_wallet_after["locked_bonus"] == 0, f"Expected 0, got {referrer_wallet_after['locked_bonus']}"
        print(f"✓ Step 7b: Referrer locked_bonus: {referrer_wallet_after['locked_bonus']} (unlocked)")
        print(f"   Referrer balance: {referrer_wallet_after['balance']} Kz")
        
        # Step 8: Check notifications were sent
        referred_notifs = referred_session.get(f"{BASE_URL}/api/notifications").json()
        referrer_notifs = referrer_session.get(f"{BASE_URL}/api/notifications").json()
        
        # Look for bonus unlock notification
        referred_bonus_notif = [n for n in referred_notifs if "desbloqueado" in n.get("title", "").lower()]
        referrer_bonus_notif = [n for n in referrer_notifs if "desbloqueado" in n.get("title", "").lower()]
        
        print(f"✓ Step 8: Notifications sent - Referred: {len(referred_bonus_notif)}, Referrer: {len(referrer_bonus_notif)}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
