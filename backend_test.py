#!/usr/bin/env python3
"""
PMC Super App - Backend API Testing
Tests all endpoints for the Angola mobility & fintech platform
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class PMCAPITester:
    def __init__(self, base_url: str = "https://mobility-hub-ao.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.session = requests.Session()
        self.admin_token = None
        self.driver_token = None
        self.passenger_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def test_api_health(self) -> bool:
        """Test if API is accessible"""
        try:
            response = self.session.get(f"{self.api_url}/")
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f" - {data.get('message', '')}"
            self.log_test("API Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("API Health Check", False, str(e))
            return False

    def test_admin_login(self) -> bool:
        """Test admin login"""
        try:
            response = self.session.post(f"{self.api_url}/auth/login", json={
                "email": "admin@pmc.ao",
                "password": "admin123"
            })
            success = response.status_code == 200
            if success:
                data = response.json()
                self.admin_token = data.get("access_token")
                user = data.get("user", {})
                details = f"Role: {user.get('role')}, Name: {user.get('name')}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Admin Login", success, details)
            return success
        except Exception as e:
            self.log_test("Admin Login", False, str(e))
            return False

    def test_driver_login(self) -> bool:
        """Test driver login"""
        try:
            response = self.session.post(f"{self.api_url}/auth/login", json={
                "email": "motorista@pmc.ao",
                "password": "motorista123"
            })
            success = response.status_code == 200
            if success:
                data = response.json()
                self.driver_token = data.get("access_token")
                user = data.get("user", {})
                details = f"Role: {user.get('role')}, Name: {user.get('name')}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Driver Login", success, details)
            return success
        except Exception as e:
            self.log_test("Driver Login", False, str(e))
            return False

    def test_passenger_registration(self) -> bool:
        """Test passenger registration"""
        try:
            timestamp = datetime.now().strftime("%H%M%S")
            response = self.session.post(f"{self.api_url}/auth/register", json={
                "email": f"test_passenger_{timestamp}@pmc.ao",
                "password": "test123",
                "name": "Passageiro Teste",
                "phone": "+244923456789",
                "role": "passenger"
            })
            success = response.status_code == 200
            if success:
                data = response.json()
                self.passenger_token = data.get("access_token")
                user = data.get("user", {})
                details = f"Role: {user.get('role')}, Email: {user.get('email')}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Passenger Registration", success, details)
            return success
        except Exception as e:
            self.log_test("Passenger Registration", False, str(e))
            return False

    def test_auth_me(self, expected_role: str, test_name: str) -> bool:
        """Test /auth/me endpoint using cookies"""
        try:
            response = self.session.get(f"{self.api_url}/auth/me")
            success = response.status_code == 200
            if success:
                data = response.json()
                role_match = data.get("role") == expected_role
                success = success and role_match
                details = f"Role: {data.get('role')}, Expected: {expected_role}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test(f"{test_name} - Auth Me", success, details)
            return success
        except Exception as e:
            self.log_test(f"{test_name} - Auth Me", False, str(e))
            return False

    def test_wallet_balance(self, test_name: str) -> bool:
        """Test wallet balance endpoint using cookies"""
        try:
            response = self.session.get(f"{self.api_url}/wallet/balance")
            success = response.status_code == 200
            if success:
                data = response.json()
                details = f"Balance: {data.get('balance', 0)} Kz, Frozen: {data.get('frozen_balance', 0)} Kz"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test(f"{test_name} - Wallet Balance", success, details)
            return success
        except Exception as e:
            self.log_test(f"{test_name} - Wallet Balance", False, str(e))
            return False

    def test_wallet_topup(self, test_name: str) -> bool:
        """Test wallet top-up (MOCK) using cookies"""
        try:
            response = self.session.post(f"{self.api_url}/wallet/topup", 
                json={
                    "amount": 5000,
                    "payment_method": "unitel_money"
                }
            )
            success = response.status_code == 200
            if success:
                data = response.json()
                details = f"New Balance: {data.get('new_balance', 0)} Kz, TxnID: {data.get('transaction_id', 'N/A')[:8]}..."
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test(f"{test_name} - Wallet Top-up", success, details)
            return success
        except Exception as e:
            self.log_test(f"{test_name} - Wallet Top-up", False, str(e))
            return False

    def test_taxi_comparison(self) -> bool:
        """Test taxi price comparison (MOCK) using cookies"""
        try:
            response = self.session.post(f"{self.api_url}/trips/compare", 
                json={
                    "origin_lat": -8.8383,
                    "origin_lng": 13.2344,
                    "destination_lat": -8.8500,
                    "destination_lng": 13.2500,
                    "origin_address": "Luanda Centro",
                    "destination_address": "Talatona"
                }
            )
            success = response.status_code == 200
            if success:
                data = response.json()
                operators = [opt.get("operator") for opt in data]
                prices = [opt.get("price") for opt in data]
                details = f"Operators: {len(operators)}, Price range: {min(prices)}-{max(prices)} Kz"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Taxi Price Comparison", success, details)
            return success
        except Exception as e:
            self.log_test("Taxi Price Comparison", False, str(e))
            return False

    def test_trip_booking(self) -> Optional[str]:
        """Test trip booking using cookies"""
        try:
            # First get trip comparison to get proper structure
            trip_data = {
                "origin_lat": -8.8383,
                "origin_lng": 13.2344,
                "destination_lat": -8.8500,
                "destination_lng": 13.2500,
                "origin_address": "Luanda Centro",
                "destination_address": "Talatona"
            }
            
            booking_data = {
                "operator": "pmc_frota",
                "estimated_price": 2500
            }
            
            # The API expects both trip and booking data in the request body
            payload = {**trip_data, **booking_data}
            
            response = self.session.post(f"{self.api_url}/trips/book", json=payload)
            success = response.status_code == 200
            trip_id = None
            if success:
                data = response.json()
                trip_data = data.get("trip", {})
                trip_id = trip_data.get("trip_id")
                details = f"Trip ID: {trip_id}, Status: {trip_data.get('status')}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Trip Booking", success, details)
            return trip_id if success else None
        except Exception as e:
            self.log_test("Trip Booking", False, str(e))
            return None

    def test_driver_status_toggle(self) -> bool:
        """Test driver online status toggle using cookies"""
        try:
            response = self.session.post(f"{self.api_url}/driver/status", 
                json={
                    "is_online": True,
                    "current_lat": -8.8383,
                    "current_lng": 13.2344
                }
            )
            success = response.status_code == 200
            if success:
                data = response.json()
                details = f"Status: {data.get('message')}, Online: {data.get('is_online')}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Driver Status Toggle", success, details)
            return success
        except Exception as e:
            self.log_test("Driver Status Toggle", False, str(e))
            return False

    def test_driver_earnings(self) -> bool:
        """Test driver earnings endpoint using cookies"""
        try:
            response = self.session.get(f"{self.api_url}/driver/earnings")
            success = response.status_code == 200
            if success:
                data = response.json()
                details = f"Total: {data.get('total_earnings', 0)} Kz, Trips: {data.get('total_trips', 0)}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Driver Earnings", success, details)
            return success
        except Exception as e:
            self.log_test("Driver Earnings", False, str(e))
            return False

    def test_admin_dashboard(self) -> bool:
        """Test admin dashboard stats using cookies"""
        try:
            response = self.session.get(f"{self.api_url}/admin/dashboard")
            success = response.status_code == 200
            if success:
                data = response.json()
                users = data.get("users", {})
                trips = data.get("trips", {})
                details = f"Users: {users.get('total', 0)}, Trips: {trips.get('total', 0)}"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Admin Dashboard", success, details)
            return success
        except Exception as e:
            self.log_test("Admin Dashboard", False, str(e))
            return False

    def test_admin_commission(self) -> bool:
        """Test admin commission management using cookies"""
        try:
            # Get current rate
            response = self.session.get(f"{self.api_url}/admin/commission")
            if response.status_code != 200:
                self.log_test("Admin Commission - Get", False, f"Status: {response.status_code}")
                return False
            
            current_rate = response.json().get("rate", 7)
            
            # Update rate
            new_rate = 8.5 if current_rate != 8.5 else 7.5
            response = self.session.put(f"{self.api_url}/admin/commission", 
                json={"commission_rate": new_rate}
            )
            success = response.status_code == 200
            if success:
                details = f"Updated from {current_rate}% to {new_rate}%"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test("Admin Commission Update", success, details)
            return success
        except Exception as e:
            self.log_test("Admin Commission Update", False, str(e))
            return False

    def test_logout(self, test_name: str) -> bool:
        """Test logout endpoint"""
        try:
            response = self.session.post(f"{self.api_url}/auth/logout")
            success = response.status_code == 200
            if success:
                data = response.json()
                details = data.get("message", "Logged out")
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
            
            self.log_test(f"{test_name} - Logout", success, details)
            return success
        except Exception as e:
            self.log_test(f"{test_name} - Logout", False, str(e))
            return False

    def run_comprehensive_test(self) -> Dict[str, Any]:
        """Run all backend tests"""
        print("🚀 Starting PMC Super App Backend Testing...")
        print(f"📍 Testing API: {self.api_url}")
        print("=" * 60)

        # Basic connectivity
        if not self.test_api_health():
            print("❌ API is not accessible. Stopping tests.")
            return self.get_results()

        # Authentication tests
        admin_login_ok = self.test_admin_login()
        driver_login_ok = self.test_driver_login()
        passenger_reg_ok = self.test_passenger_registration()

        # Test /auth/me for each role
        if admin_login_ok:
            self.test_auth_me("admin", "Admin")
        
        if driver_login_ok:
            # Need to login as driver again since we tested admin
            self.test_driver_login()
            self.test_auth_me("driver", "Driver")
        
        if passenger_reg_ok:
            # Need to login as passenger again
            self.test_passenger_registration()
            self.test_auth_me("passenger", "Passenger")

        # Wallet tests (passenger)
        if passenger_reg_ok:
            self.test_wallet_balance("Passenger")
            self.test_wallet_topup("Passenger")
            
            # Trip tests
            self.test_taxi_comparison()
            trip_id = self.test_trip_booking()

        # Driver tests
        if driver_login_ok:
            # Login as driver for driver-specific tests
            self.test_driver_login()
            self.test_wallet_balance("Driver")
            self.test_driver_status_toggle()
            self.test_driver_earnings()

        # Admin tests
        if admin_login_ok:
            # Login as admin for admin-specific tests
            self.test_admin_login()
            self.test_admin_dashboard()
            self.test_admin_commission()

        # Logout tests
        self.test_logout("General")

        return self.get_results()

    def get_results(self) -> Dict[str, Any]:
        """Get test results summary"""
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        return {
            "summary": {
                "total_tests": self.tests_run,
                "passed": self.tests_passed,
                "failed": self.tests_run - self.tests_passed,
                "success_rate": round(success_rate, 1)
            },
            "test_results": self.test_results,
            "timestamp": datetime.now().isoformat()
        }

def main():
    """Main test execution"""
    tester = PMCAPITester()
    results = tester.run_comprehensive_test()
    
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    summary = results["summary"]
    print(f"Total Tests: {summary['total_tests']}")
    print(f"✅ Passed: {summary['passed']}")
    print(f"❌ Failed: {summary['failed']}")
    print(f"📈 Success Rate: {summary['success_rate']}%")
    
    # Save results to file
    with open("/app/backend_test_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    print(f"\n💾 Detailed results saved to: /app/backend_test_results.json")
    
    # Return appropriate exit code
    return 0 if summary['success_rate'] >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())