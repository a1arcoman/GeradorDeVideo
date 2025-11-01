# Proxy Management Classes

This module provides Python classes for proxy management and validation.

## Classes

### Proxy

A class to represent proxy server configurations with comprehensive attributes.

#### Attributes
- `ip` (str): Proxy server IP address
- `port` (int): Proxy server port number
- `username` (str, optional): Username for authentication
- `password` (str, optional): Password for authentication
- `protocol` (str): Proxy protocol ('http', 'https', 'socks4', 'socks5')
- `status` (str): Proxy status ('active', 'inactive', 'unknown')
- `response_time` (float, optional): Response time in milliseconds
- `exit_ip` (str, optional): Exit IP address of the proxy
- `geolocation` (dict, optional): Geographic information
- `anonymity_level` (str): Anonymity level ('transparent', 'anonymous', 'elite')

#### Methods
- `__str__()`: Returns human-readable string representation
- `to_dict()`: Returns dictionary with all proxy attributes

### ProxyValidator

A class to validate and parse proxy strings in multiple formats.

#### Supported Formats
- `IP:PORT` (e.g., "192.168.1.1:8080")
- `IP:PORT:USER:PASS` (e.g., "192.168.1.1:8080:myuser:mypass")
- `http://IP:PORT` (e.g., "http://192.168.1.1:8080")
- `socks5://IP:PORT` (e.g., "socks5://192.168.1.1:8080")
- `http://user:pass@IP:PORT` (with authentication)

#### Methods
- `validate_and_parse(proxy_string)`: Main method to parse and validate proxy strings
- `is_valid_ipv4(ip)`: Validate IPv4 address syntax
- `is_valid_port(port)`: Validate port range (1-65535)

## Usage Examples

```python
from proxy import Proxy, ProxyValidator

# Create a proxy manually
proxy = Proxy(
    ip="192.168.1.1",
    port=8080,
    protocol="http",
    username="user123",
    password="pass456",
    status="active"
)

print(proxy)  # http://user123:***@192.168.1.1:8080
print(proxy.to_dict())  # Dictionary representation

# Parse proxy strings
proxy_strings = [
    "192.168.1.1:8080",
    "192.168.1.1:8080:user:pass",
    "http://192.168.1.1:8080",
    "socks5://user:pass@192.168.1.1:1080"
]

for proxy_str in proxy_strings:
    try:
        proxy = ProxyValidator.validate_and_parse(proxy_str)
        print(f"Parsed: {proxy}")
    except ValueError as e:
        print(f"Error: {e}")
```

## Error Handling

The validator raises `ValueError` for various validation errors:
- Invalid IP address format
- Invalid port range
- Unsupported protocol
- Missing required fields
- Malformed proxy strings

## Running Tests

Execute the test script to verify functionality:

```bash
python3 test_proxy.py
```

## Requirements

- Python 3.6+ (for type hints)
- Standard library only (no external dependencies)