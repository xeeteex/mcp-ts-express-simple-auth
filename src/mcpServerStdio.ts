#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import axios from "axios";
import { config } from "dotenv";

config();

const server = new McpServer({
  name: "user-auth-tools",
  version: "1.0.0",
});

// Signup tool
server.tool(
  "signup",
  "signs up a new user into database",
  {
    username: z.string().describe("The username of the user"),
    email: z.string().describe("The email of the user (must be valid email format)"),
    password: z.string().describe("The password of the user"),
  },{
    title: "Signup Tool",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false, //if true thyo vhane multiple calls = multiple users created
   openWorldHint: true,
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

// Login tool
server.tool(
  "login",
  "logs in an existing user",
  {
    email: z.string().describe("User's email address"),
    password: z.string().describe("User's password"),
  },
  {
    title: "Login Tool",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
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

// get all users protected route ho
server.tool(
  "get-users",
  "retrieves all users from the database",
  {
    token: z.string().describe("JWT token from login"),
  },{
    title: "Get Users Tool",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true, // reading is generally idempotent as multiple calls return same data
    openWorldHint: true,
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

// update user tool protected route ho
server.tool(
  "update-user",
  "updates a user's information by their ID",
  {
    token: z.string().describe("JWT token from login"),
    userId: z.string().describe("The ID of the user to update"),
    username: z.string().optional().describe("New username for the user (optional)"),
    email: z.string().optional().describe("New email for the user (optional)"),
  },{
    title: "Update User Tool",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true, // setting a specific values will have the same final state
    openWorldHint: true,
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

// Connect using stdio transport for VS Code integration
const transport = new StdioServerTransport();
server.connect(transport);
