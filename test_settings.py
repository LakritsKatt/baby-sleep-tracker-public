#!/usr/bin/env python3
"""
Quick test script to verify settings update is working
"""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_settings():
    try:
        # Get current settings
        print("1. Getting current settings...")
        response = requests.get(f"{BASE_URL}/settings")
        if response.status_code == 200:
            current_settings = response.json()
            print(f"Current settings: {json.dumps(current_settings, indent=2)}")
        else:
            print(f"Failed to get settings: {response.status_code} - {response.text}")
            return
        
        # Update settings with new session window
        print("\n2. Updating session window to 36 hours...")
        update_data = {
            "night_start": current_settings["night_start"],
            "night_end": current_settings["night_end"], 
            "session_window_hours": 36
        }
        
        response = requests.put(f"{BASE_URL}/settings", json=update_data)
        if response.status_code == 200:
            updated_settings = response.json()
            print(f"Updated settings: {json.dumps(updated_settings, indent=2)}")
        else:
            print(f"Failed to update settings: {response.status_code} - {response.text}")
            return
            
        # Verify the update persisted
        print("\n3. Verifying settings were saved...")
        response = requests.get(f"{BASE_URL}/settings")
        if response.status_code == 200:
            final_settings = response.json()
            print(f"Final settings: {json.dumps(final_settings, indent=2)}")
            
            if final_settings["session_window_hours"] == 36:
                print("✅ SUCCESS: Settings update worked!")
            else:
                print("❌ FAILED: Settings did not persist")
        else:
            print(f"Failed to verify settings: {response.status_code} - {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: Could not connect to server. Make sure it's running on port 8000")
    except Exception as e:
        print(f"❌ ERROR: {e}")

if __name__ == "__main__":
    test_settings()