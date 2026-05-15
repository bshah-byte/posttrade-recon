"""
MCP-style tool surfaces. Each module here corresponds to a separate MCP server
in the production architecture, fronted by Bedrock AgentCore Gateway:

    ivp-security-master   -> ivp_security_master.py
    bloomberg-refdata     -> bloomberg_refdata.py
    trade-breaks          -> trade_breaks.py
    approvals             -> approvals.py

Tool function signatures and JSON shapes are kept identical to what a FastMCP
server would expose, so the agent code does not change when these are
extracted into real MCP servers.
"""
