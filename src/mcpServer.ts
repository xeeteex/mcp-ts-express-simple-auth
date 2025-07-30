import express from "express";
import { config } from "dotenv";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";
import cors from "cors";
import axios from "axios";


config();

const server = new McpServer({
  name: "user-auth-tools",
  version: "1.0.0",
});


server.tool(
  "signup",
  {
    username: z.string().describe("The username of the user"),
    email: z.string().email().describe("The email of the user"),
    password: z.string().describe("The password of the user"),
  },
  async ({ username, email, password }) => {
    try {
      const response = await axios.post("http://localhost:3000/api/auth/signup", {
        username,
        email,
        password,
      });
      return {
        content: [
          {
            type: "text",
            text: `Signup successful! Token: ${response.data.token}`,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: "text",
            text: `Signup failed: ${error.response?.data?.message || error.message}`,
          },
        ],
      };
    }
  }
);


server.tool(
  "login",
  {
    email: z.string().email().describe("User's email"),
    password: z.string().describe("User's password"),
  },
  async ({ email, password }) => {
    try {
      const response = await axios.post("http://localhost:3000/api/auth/login", {
        email,
        password,
      });
      return {
        content: [
          {
            type: "text",
            text: `Login successful! Token: ${response.data.token}`,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: "text",
            text: `Login failed: ${error.response?.data?.message || error.message}`,
          },
        ],
      };
    }
  }
);


server.tool(
  "get-users",
  {
    token: z.string().describe("JWT token from login"),
  },
  async ({ token }) => {
    try {
      const response = await axios.get("http://localhost:3000/api/auth/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return {
        content: [
          {
            type: "text",
            text: `${response.data.message}\n\nUsers:\n${JSON.stringify(response.data.users, null, 2)}`,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get users: ${error.response?.data?.message || error.message}`,
          },
        ],
      };
    }
  }
);

server.tool(
  "update-user",
  "Updates a user's information",
  {
    token: z.string().describe("JWT token from login"),
    userId: z.string().describe("The ID of the user to update"),
    username: z.string().optional().describe("New username for the user (optional)"),
    email: z.string().optional().describe("New email for the user (optional)"),
  },
  async ({ token, userId, username, email }) => {
    try {
      // Build the update payload
      const updateData: any = {};
      if (username) updateData.username = username;
      if (email) updateData.email = email;

      if (Object.keys(updateData).length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No update data provided. Please specify at least username or email to update.",
            },
          ],
        };
      }

      const response = await axios.put(`http://localhost:3000/api/auth/users/${userId}`, updateData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      return {
        content: [
          {
            type: "text",
            text: `${response.data.message}\n\nUpdated User:\n${JSON.stringify(response.data.user, null, 2)}`,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to update user: ${error.response?.data?.message || error.message}`,
          },
        ],
      };
    }
  }
);

const app = express();

// Configure CORS middleware to allow all origins
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    credentials: false,
  })
);

// Body parser for JSON
app.use(express.json());

// Add a simple root route handler
app.get("/", (req, res) => {
  res.json({
    name: "User Auth MCP SSE Server",
    version: "1.0.0",
    status: "running",
    endpoints: {
      "/": "Server information (this response)",
      "/sse": "Server-Sent Events endpoint for MCP connection",
      "/messages": "POST endpoint for MCP messages",
    },
    tools: [
      { name: "signup", description: "Sign up a new user" },
      { name: "login", description: "Login a user" },
      { name: "get-users", description: "Get all users (requires JWT token)" },
    ],
  });
});

const transports = new Map<string, SSEServerTransport>();
let currentTransport: SSEServerTransport | null = null;

app.get("/sse", async (req, res) => {
  try {
    console.log('SSE connection request received');

    // Create transport and store it (let it handle headers)
    const transport = new SSEServerTransport("/messages", res);
    currentTransport = transport;

    // Connect server to transport
    await server.connect(transport);
    console.log(`MCP server connected via SSE`);

    // Handle client disconnect
    req.on('close', () => {
      console.log(`Client disconnected`);
      currentTransport = null;
    });

  } catch (error) {
    console.error('SSE connection error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to establish SSE connection' });
    }
  }
});

app.post("/messages", async (req, res) => {
  try {
    console.log('Received message:', req.body);
    
    if (currentTransport) {
      await currentTransport.handlePostMessage(req, res);
    } else {
      res.status(503).json({ error: "SSE transport not initialized" });
    }
  } catch (error) {
    console.error('Message handling error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to handle message' });
    }
  }
});

const PORT = process.env.MCP_PORT || 4000;
app.listen(PORT, () => {
  console.log(`User Auth MCP SSE Server running on port ${PORT}`);
});