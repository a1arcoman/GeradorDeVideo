#!/usr/bin/env python3
"""
Test script for proxy classes functionality.
"""

from proxy import Proxy, ProxyValidator


def test_proxy_class():
    """Test Proxy class functionality."""
    print("=== Testing Proxy Class ===")
    
    # Test basic proxy
    proxy1 = Proxy(
        ip="192.168.1.1",
        port=8080,
        protocol="http",
        status="active",
        response_time=150.5,
        exit_ip="203.0.113.1",
        geolocation={"country": "US", "city": "New York"},
        anonymity_level="elite"
    )
    
    print(f"String representation: {proxy1}")
    print(f"Dictionary representation: {proxy1.to_dict()}")
    print()
    
    # Test proxy with authentication
    proxy2 = Proxy(
        ip="10.0.0.1",
        port=3128,
        username="user123",
        password="pass456",
        protocol="socks5"
    )
    
    print(f"Proxy with auth: {proxy2}")
    print(f"Auth proxy dict: {proxy2.to_dict()}")
    print()


def test_proxy_validator():
    """Test ProxyValidator class functionality."""
    print("=== Testing ProxyValidator Class ===")
    
    test_cases = [
        "192.168.1.1:8080",
        "192.168.1.1:8080:myuser:mypass",
        "http://192.168.1.1:8080",
        "https://192.168.1.1:443",
        "socks4://192.168.1.1:1080",
        "socks5://192.168.1.1:1080",
        "http://user:pass@192.168.1.1:8080",
        "socks5://john:doe@10.0.0.1:1080"
    ]
    
    for test_case in test_cases:
        try:
            proxy = ProxyValidator.validate_and_parse(test_case)
            print(f"✓ '{test_case}' -> {proxy}")
        except ValueError as e:
            print(f"✗ '{test_case}' -> Error: {e}")
    
    print()


def test_validation_errors():
    """Test validation error cases."""
    print("=== Testing Validation Errors ===")
    
    error_cases = [
        "",  # Empty string
        "invalid",  # Invalid format
        "256.256.256.256:8080",  # Invalid IP
        "192.168.1.1:99999",  # Invalid port
        "192.168.1.1:0",  # Invalid port (too low)
        "ftp://192.168.1.1:21",  # Unsupported protocol
        "http://192.168.1.1",  # Missing port
        "://192.168.1.1:8080",  # Missing protocol
    ]
    
    for error_case in error_cases:
        try:
            proxy = ProxyValidator.validate_and_parse(error_case)
            print(f"✗ '{error_case}' -> Should have failed but got: {proxy}")
        except ValueError as e:
            print(f"✓ '{error_case}' -> Correctly rejected: {e}")
    
    print()


if __name__ == "__main__":
    test_proxy_class()
    test_proxy_validator()
    test_validation_errors()
    print("All tests completed!")