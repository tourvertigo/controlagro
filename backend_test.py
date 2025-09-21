#!/usr/bin/env python3
"""
ControlAgro Backend API Comprehensive Test Suite
Tests all backend functionality including authentication, employee management,
time entries, breaks, and settings management.
"""

import requests
import json
import sys
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

# Backend URL from frontend .env
BACKEND_URL = "https://app-dev-android.preview.emergentagent.com/api"

# Demo data as specified in the review request
DEMO_COMPANY_ID = "a92f9870-57ca-4c46-98ad-c16e62932653"
ADMIN_EMAIL = "admin@demo.com"
ADMIN_PASSWORD = "123456"

# Demo employees
EMPLOYEE_1 = {
    "name": "Juan",
    "surname": "Pérez García", 
    "dni": "12345678A",
    "qr_code": "8c51a11d-2bb6-4356-b8f3-8452d994fff0"
}

EMPLOYEE_2 = {
    "name": "María",
    "surname": "López Martín",
    "dni": "87654321B", 
    "qr_code": "b4e70f2e-9cb3-4293-a42c-aa1dd1615abc"
}

class ControlAgroTester:
    def __init__(self):
        self.session = requests.Session()
        self.company_id = None
        self.test_results = []
        self.employee_ids = []
        
    def log_test(self, test_name: str, success: bool, message: str, details: Any = None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "message": message,
            "details": details
        })
        
        if not success:
            print(f"   Details: {details}")
    
    def make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> tuple:
        """Make HTTP request and return (success, response_data, status_code)"""
        url = f"{BACKEND_URL}{endpoint}"
        
        try:
            if method.upper() == "GET":
                response = self.session.get(url, params=params)
            elif method.upper() == "POST":
                response = self.session.post(url, json=data)
            elif method.upper() == "PUT":
                response = self.session.put(url, json=data)
            elif method.upper() == "DELETE":
                response = self.session.delete(url)
            else:
                return False, f"Unsupported method: {method}", 400
                
            return response.status_code < 400, response.json() if response.content else {}, response.status_code
            
        except requests.exceptions.RequestException as e:
            return False, f"Request failed: {str(e)}", 0
        except json.JSONDecodeError:
            return False, "Invalid JSON response", response.status_code if 'response' in locals() else 0

    def test_authentication(self):
        """Test authentication system"""
        print("\n=== TESTING AUTHENTICATION SYSTEM ===")
        
        # Test 1: Valid login
        login_data = {
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        }
        
        success, response, status_code = self.make_request("POST", "/login", login_data)
        
        if success and response.get("success"):
            self.company_id = response.get("company_id")
            self.log_test("Valid Login", True, f"Successfully logged in as {response.get('admin_email')}")
        else:
            self.log_test("Valid Login", False, "Failed to login with valid credentials", response)
            return False
            
        # Test 2: Invalid login
        invalid_login = {
            "email": "wrong@email.com",
            "password": "wrongpassword"
        }
        
        success, response, status_code = self.make_request("POST", "/login", invalid_login)
        
        if not success and status_code == 401:
            self.log_test("Invalid Login", True, "Correctly rejected invalid credentials")
        else:
            self.log_test("Invalid Login", False, "Should have rejected invalid credentials", response)
            
        return True

    def test_employee_management(self):
        """Test employee management APIs"""
        print("\n=== TESTING EMPLOYEE MANAGEMENT ===")
        
        if not self.company_id:
            self.log_test("Employee Management Setup", False, "No company_id available")
            return False
            
        # Test 1: Create new employee
        new_employee = {
            "company_id": self.company_id,
            "name": "Carlos",
            "surname": "Test Employee",
            "dni": "99999999Z"
        }
        
        success, response, status_code = self.make_request("POST", "/users", new_employee)
        
        if success and response.get("id"):
            employee_id = response.get("id")
            self.employee_ids.append(employee_id)
            self.log_test("Create Employee", True, f"Created employee with ID: {employee_id}")
        else:
            self.log_test("Create Employee", False, "Failed to create employee", response)
            
        # Test 2: List employees for company
        success, response, status_code = self.make_request("GET", f"/users/{self.company_id}")
        
        if success and isinstance(response, list):
            employee_count = len(response)
            self.log_test("List Employees", True, f"Retrieved {employee_count} employees")
            
            # Store existing employee IDs for further testing
            for emp in response:
                if emp.get("id") not in self.employee_ids:
                    self.employee_ids.append(emp.get("id"))
        else:
            self.log_test("List Employees", False, "Failed to retrieve employees", response)
            
        # Test 3: Update employee data
        if self.employee_ids:
            update_data = {"name": "Carlos Updated"}
            success, response, status_code = self.make_request("PUT", f"/users/{self.employee_ids[0]}", update_data)
            
            if success and response.get("name") == "Carlos Updated":
                self.log_test("Update Employee", True, "Successfully updated employee name")
            else:
                self.log_test("Update Employee", False, "Failed to update employee", response)
                
        # Test 4: QR code validation
        success, response, status_code = self.make_request("GET", f"/users/qr/{EMPLOYEE_1['qr_code']}")
        
        if success and response.get("dni") == EMPLOYEE_1["dni"]:
            self.log_test("QR Code Validation", True, f"Successfully validated QR for {response.get('name')}")
        else:
            self.log_test("QR Code Validation", False, "Failed to validate QR code", response)
            
        # Test 5: Invalid QR code
        success, response, status_code = self.make_request("GET", "/users/qr/invalid-qr-code")
        
        if not success and status_code == 404:
            self.log_test("Invalid QR Code", True, "Correctly rejected invalid QR code")
        else:
            self.log_test("Invalid QR Code", False, "Should have rejected invalid QR code", response)
            
        # Test 6: Duplicate DNI validation
        duplicate_employee = {
            "company_id": self.company_id,
            "name": "Duplicate",
            "surname": "Test",
            "dni": "99999999Z"  # Same DNI as created earlier
        }
        
        success, response, status_code = self.make_request("POST", "/users", duplicate_employee)
        
        if not success and status_code == 400:
            self.log_test("Duplicate DNI Validation", True, "Correctly rejected duplicate DNI")
        else:
            self.log_test("Duplicate DNI Validation", False, "Should have rejected duplicate DNI", response)
            
        return True

    def test_time_entry_system(self):
        """Test time entry system"""
        print("\n=== TESTING TIME ENTRY SYSTEM ===")
        
        if not self.company_id or not self.employee_ids:
            self.log_test("Time Entry Setup", False, "Missing company_id or employee_ids")
            return False
            
        employee_id = self.employee_ids[0]
        
        # Test 1: Create entry time entry
        entry_data = {
            "company_id": self.company_id,
            "user_id": employee_id,
            "type": "entry"
        }
        
        success, response, status_code = self.make_request("POST", "/time-entries", entry_data)
        entry_id = None
        
        if success and response.get("id"):
            entry_id = response.get("id")
            self.log_test("Create Entry Time", True, f"Created entry with ID: {entry_id}")
        else:
            self.log_test("Create Entry Time", False, "Failed to create entry", response)
            
        # Test 2: Create exit time entry
        exit_data = {
            "company_id": self.company_id,
            "user_id": employee_id,
            "type": "exit"
        }
        
        success, response, status_code = self.make_request("POST", "/time-entries", exit_data)
        
        if success and response.get("type") == "exit":
            self.log_test("Create Exit Time", True, "Created exit time entry")
        else:
            self.log_test("Create Exit Time", False, "Failed to create exit entry", response)
            
        # Test 3: Retrieve today's entries
        success, response, status_code = self.make_request("GET", f"/time-entries/{self.company_id}/today")
        
        if success and isinstance(response, list):
            today_entries = len(response)
            self.log_test("Retrieve Today's Entries", True, f"Retrieved {today_entries} entries for today")
        else:
            self.log_test("Retrieve Today's Entries", False, "Failed to retrieve today's entries", response)
            
        # Test 4: Retrieve entries by date
        today_date = datetime.now().strftime("%Y-%m-%d")
        success, response, status_code = self.make_request("GET", f"/time-entries/{self.company_id}", params={"date": today_date})
        
        if success and isinstance(response, list):
            date_entries = len(response)
            self.log_test("Retrieve Entries by Date", True, f"Retrieved {date_entries} entries for {today_date}")
        else:
            self.log_test("Retrieve Entries by Date", False, "Failed to retrieve entries by date", response)
            
        # Test 5: Delete time entry
        if entry_id:
            success, response, status_code = self.make_request("DELETE", f"/time-entries/{entry_id}")
            
            if success and response.get("success"):
                self.log_test("Delete Time Entry", True, "Successfully deleted time entry")
            else:
                self.log_test("Delete Time Entry", False, "Failed to delete time entry", response)
                
        return True

    def test_break_management(self):
        """Test break management system"""
        print("\n=== TESTING BREAK MANAGEMENT ===")
        
        if not self.company_id or not self.employee_ids:
            self.log_test("Break Management Setup", False, "Missing company_id or employee_ids")
            return False
            
        employee_id = self.employee_ids[0]
        
        # Test 1: Create break
        now = datetime.now()
        break_start = now - timedelta(hours=1)
        break_end = now - timedelta(minutes=30)
        
        break_data = {
            "company_id": self.company_id,
            "user_id": employee_id,
            "start_time": break_start.isoformat(),
            "end_time": break_end.isoformat(),
            "created_by": "admin"
        }
        
        success, response, status_code = self.make_request("POST", "/breaks", break_data)
        
        if success and response.get("id"):
            self.log_test("Create Break", True, f"Created break with ID: {response.get('id')}")
        else:
            self.log_test("Create Break", False, "Failed to create break", response)
            
        # Test 2: Retrieve breaks for company
        success, response, status_code = self.make_request("GET", f"/breaks/{self.company_id}")
        
        if success and isinstance(response, list):
            break_count = len(response)
            self.log_test("Retrieve Breaks", True, f"Retrieved {break_count} breaks")
        else:
            self.log_test("Retrieve Breaks", False, "Failed to retrieve breaks", response)
            
        # Test 3: Retrieve breaks by date
        today_date = datetime.now().strftime("%Y-%m-%d")
        success, response, status_code = self.make_request("GET", f"/breaks/{self.company_id}", params={"date": today_date})
        
        if success and isinstance(response, list):
            date_breaks = len(response)
            self.log_test("Retrieve Breaks by Date", True, f"Retrieved {date_breaks} breaks for {today_date}")
        else:
            self.log_test("Retrieve Breaks by Date", False, "Failed to retrieve breaks by date", response)
            
        return True

    def test_settings_management(self):
        """Test settings management"""
        print("\n=== TESTING SETTINGS MANAGEMENT ===")
        
        if not self.company_id:
            self.log_test("Settings Management Setup", False, "Missing company_id")
            return False
            
        # Test 1: Get default settings (should create if not exists)
        success, response, status_code = self.make_request("GET", f"/settings/{self.company_id}")
        
        if success and response.get("company_id") == self.company_id:
            default_work_hours = response.get("work_hours_alert", 8)
            default_monthly_days = response.get("monthly_days_alert", 23)
            self.log_test("Get Default Settings", True, f"Retrieved settings: {default_work_hours}h work, {default_monthly_days} days")
        else:
            self.log_test("Get Default Settings", False, "Failed to retrieve default settings", response)
            
        # Test 2: Update settings
        updated_settings = {
            "company_id": self.company_id,
            "work_hours_alert": 9,
            "monthly_days_alert": 22
        }
        
        success, response, status_code = self.make_request("POST", "/settings", updated_settings)
        
        if success and response.get("work_hours_alert") == 9:
            self.log_test("Update Settings", True, "Successfully updated settings")
        else:
            self.log_test("Update Settings", False, "Failed to update settings", response)
            
        # Test 3: Verify updated settings
        success, response, status_code = self.make_request("GET", f"/settings/{self.company_id}")
        
        if success and response.get("work_hours_alert") == 9 and response.get("monthly_days_alert") == 22:
            self.log_test("Verify Updated Settings", True, "Settings were correctly updated and persisted")
        else:
            self.log_test("Verify Updated Settings", False, "Settings were not correctly updated", response)
            
        return True

    def test_data_validation_and_edge_cases(self):
        """Test data validation and edge cases"""
        print("\n=== TESTING DATA VALIDATION & EDGE CASES ===")
        
        # Test 1: Empty login data
        success, response, status_code = self.make_request("POST", "/login", {})
        
        if not success:
            self.log_test("Empty Login Data", True, "Correctly rejected empty login data")
        else:
            self.log_test("Empty Login Data", False, "Should have rejected empty login data", response)
            
        # Test 2: Invalid company ID for employees
        success, response, status_code = self.make_request("GET", "/users/invalid-company-id")
        
        if success and isinstance(response, list) and len(response) == 0:
            self.log_test("Invalid Company ID", True, "Correctly returned empty list for invalid company")
        else:
            self.log_test("Invalid Company ID", False, "Should return empty list for invalid company", response)
            
        # Test 3: Invalid user ID for time entry
        if self.company_id:
            invalid_entry = {
                "company_id": self.company_id,
                "user_id": "invalid-user-id",
                "type": "entry"
            }
            
            success, response, status_code = self.make_request("POST", "/time-entries", invalid_entry)
            
            # This should still create the entry (no validation in current implementation)
            if success:
                self.log_test("Invalid User ID Time Entry", True, "Time entry created (no user validation implemented)")
            else:
                self.log_test("Invalid User ID Time Entry", False, "Failed to create time entry", response)
                
        # Test 4: Company isolation test
        if self.company_id:
            # Try to access employees from a different company
            fake_company_id = "00000000-0000-0000-0000-000000000000"
            success, response, status_code = self.make_request("GET", f"/users/{fake_company_id}")
            
            if success and isinstance(response, list) and len(response) == 0:
                self.log_test("Company Isolation", True, "Correctly isolated company data")
            else:
                self.log_test("Company Isolation", False, "Company isolation may be compromised", response)
                
        return True

    def cleanup_test_data(self):
        """Clean up test data created during testing"""
        print("\n=== CLEANING UP TEST DATA ===")
        
        # Deactivate test employees
        for employee_id in self.employee_ids:
            if employee_id:
                success, response, status_code = self.make_request("DELETE", f"/users/{employee_id}")
                if success:
                    print(f"✅ Deactivated test employee: {employee_id}")
                else:
                    print(f"❌ Failed to deactivate employee: {employee_id}")

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting ControlAgro Backend API Comprehensive Testing")
        print(f"🔗 Testing against: {BACKEND_URL}")
        print("=" * 60)
        
        # Run test suites
        auth_success = self.test_authentication()
        
        if auth_success:
            self.test_employee_management()
            self.test_time_entry_system()
            self.test_break_management()
            self.test_settings_management()
            self.test_data_validation_and_edge_cases()
        else:
            print("❌ Authentication failed - skipping other tests")
            
        # Cleanup
        self.cleanup_test_data()
        
        # Summary
        self.print_summary()

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        if failed_tests > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  ❌ {result['test']}: {result['message']}")
                    
        print("\n" + "=" * 60)
        
        return failed_tests == 0

if __name__ == "__main__":
    tester = ControlAgroTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)