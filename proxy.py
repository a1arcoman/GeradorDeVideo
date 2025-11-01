"""
Proxy management classes for handling proxy configurations and validation.

This module provides:
- Proxy: A class to represent proxy server configurations
- ProxyValidator: A class to parse and validate proxy strings in various formats
"""

import re
from typing import Dict, Optional, Union
from urllib.parse import urlparse


class Proxy:
    """
    Represents a proxy server configuration with various attributes.
    """
    
    def __init__(
        self,
        ip: str,
        port: int,
        protocol: str = 'http',
        username: Optional[str] = None,
        password: Optional[str] = None,
        status: str = 'unknown',
        response_time: Optional[float] = None,
        exit_ip: Optional[str] = None,
        geolocation: Optional[Dict[str, str]] = None,
        anonymity_level: str = 'anonymous'
    ):
        """
        Initialize a Proxy instance.
        
        Args:
            ip: Proxy server IP address
            port: Proxy server port number
            protocol: Proxy protocol ('http', 'https', 'socks4', 'socks5')
            username: Optional username for authentication
            password: Optional password for authentication
            status: Proxy status ('active', 'inactive', 'unknown')
            response_time: Response time in milliseconds
            exit_ip: Exit IP address of the proxy
            geolocation: Geographic information dictionary
            anonymity_level: Anonymity level ('transparent', 'anonymous', 'elite')
        """
        self.ip = ip
        self.port = port
        self.username = username
        self.password = password
        self.protocol = protocol.lower()
        self.status = status
        self.response_time = response_time
        self.exit_ip = exit_ip
        self.geolocation = geolocation or {}
        self.anonymity_level = anonymity_level
    
    def __str__(self) -> str:
        """
        Return a human-readable string representation of the proxy.
        
        Returns:
            Formatted string representation
        """
        auth_part = ""
        if self.username and self.password:
            auth_part = f"{self.username}:***@"
        elif self.username:
            auth_part = f"{self.username}@"
        
        return f"{self.protocol}://{auth_part}{self.ip}:{self.port}"
    
    def to_dict(self) -> Dict[str, Union[str, int, float, Dict[str, str], None]]:
        """
        Return a dictionary with all proxy attributes.
        
        Returns:
            Dictionary containing all proxy attributes
        """
        return {
            'ip': self.ip,
            'port': self.port,
            'username': self.username,
            'password': self.password,
            'protocol': self.protocol,
            'status': self.status,
            'response_time': self.response_time,
            'exit_ip': self.exit_ip,
            'geolocation': self.geolocation,
            'anonymity_level': self.anonymity_level
        }


class ProxyValidator:
    """
    Validates and parses proxy strings in multiple formats.
    """
    
    # IPv4 address regex pattern
    IPV4_PATTERN = re.compile(r'^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$')
    
    # Supported protocols
    SUPPORTED_PROTOCOLS = {'http', 'https', 'socks4', 'socks5'}
    
    @classmethod
    def is_valid_ipv4(cls, ip: str) -> bool:
        """
        Validate IPv4 address syntax.
        
        Args:
            ip: IP address string to validate
            
        Returns:
            True if valid IPv4 address, False otherwise
        """
        return bool(cls.IPV4_PATTERN.match(ip))
    
    @classmethod
    def is_valid_port(cls, port: Union[str, int]) -> bool:
        """
        Validate port range (1-65535).
        
        Args:
            port: Port number to validate
            
        Returns:
            True if valid port range, False otherwise
        """
        try:
            port_int = int(port)
            return 1 <= port_int <= 65535
        except (ValueError, TypeError):
            return False
    
    @classmethod
    def parse_ip_port_format(cls, proxy_string: str) -> Proxy:
        """
        Parse IP:PORT format proxy string.
        
        Args:
            proxy_string: Proxy string in IP:PORT format
            
        Returns:
            Proxy instance
            
        Raises:
            ValueError: If format is invalid
        """
        parts = proxy_string.split(':')
        
        if len(parts) == 2:
            # IP:PORT format
            ip, port = parts
            username, password = None, None
        elif len(parts) == 4:
            # IP:PORT:USER:PASS format
            ip, port, username, password = parts
        else:
            raise ValueError(f"Invalid IP:PORT format: {proxy_string}")
        
        if not cls.is_valid_ipv4(ip):
            raise ValueError(f"Invalid IP address: {ip}")
        
        if not cls.is_valid_port(port):
            raise ValueError(f"Invalid port number: {port}")
        
        return Proxy(
            ip=ip,
            port=int(port),
            username=username,
            password=password,
            protocol='http'
        )
    
    @classmethod
    def parse_url_format(cls, proxy_string: str) -> Proxy:
        """
        Parse URL format proxy string.
        
        Args:
            proxy_string: Proxy string in URL format
            
        Returns:
            Proxy instance
            
        Raises:
            ValueError: If format is invalid
        """
        try:
            parsed = urlparse(proxy_string)
            
            if not parsed.hostname:
                raise ValueError(f"No hostname found in: {proxy_string}")
            
            if not parsed.port:
                raise ValueError(f"No port found in: {proxy_string}")
            
            if parsed.scheme and parsed.scheme.lower() not in cls.SUPPORTED_PROTOCOLS:
                raise ValueError(f"Unsupported protocol: {parsed.scheme}")
            
            if not cls.is_valid_ipv4(parsed.hostname):
                raise ValueError(f"Invalid IP address: {parsed.hostname}")
            
            if not cls.is_valid_port(parsed.port):
                raise ValueError(f"Invalid port number: {parsed.port}")
            
            return Proxy(
                ip=parsed.hostname,
                port=parsed.port,
                username=parsed.username,
                password=parsed.password,
                protocol=parsed.scheme.lower() or 'http'
            )
        except Exception as e:
            if isinstance(e, ValueError):
                raise
            raise ValueError(f"Invalid URL format: {proxy_string}") from e
    
    @classmethod
    def validate_and_parse(cls, proxy_string: str) -> Proxy:
        """
        Validate and parse proxy string in multiple formats.
        
        Supported formats:
        - IP:PORT (e.g., "192.168.1.1:8080")
        - IP:PORT:USER:PASS (e.g., "192.168.1.1:8080:myuser:mypass")
        - http://IP:PORT (e.g., "http://192.168.1.1:8080")
        - socks5://IP:PORT (e.g., "socks5://192.168.1.1:8080")
        - http://user:pass@IP:PORT (with authentication)
        
        Args:
            proxy_string: Proxy string to parse and validate
            
        Returns:
            Proxy instance
            
        Raises:
            ValueError: If proxy string format is invalid or validation fails
        """
        if not proxy_string or not isinstance(proxy_string, str):
            raise ValueError("Proxy string must be a non-empty string")
        
        proxy_string = proxy_string.strip()
        
        # Check if it's a URL format (contains ://)
        if '://' in proxy_string:
            return cls.parse_url_format(proxy_string)
        else:
            # Treat as IP:PORT format
            return cls.parse_ip_port_format(proxy_string)