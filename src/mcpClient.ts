import { google } from "@ai-sdk/google";
import { select, input } from "@inquirer/prompts";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { generateText, jsonSchema, tool, ToolSet } from "ai";
import { z } from "zod";
import { config } from "dotenv";

// Load environment variables
config();

// Define Tool type
interface Tool {
  name: string;
  description?: string;
  annotations?: any;
  inputSchema: {
    properties?: Record<string, any>;
  };
}

const mcp = new Client({
  name: "user-auth-client",
  version: "1.0.0",
  capabilities: { sampling: {} },
});

const transport = new StdioClientTransport({
  command: "npx",
  args: ["ts-node", "src/mcpServerStdio.ts"],
  stderr: "ignore",
});

async function main() {
  try {
    await mcp.connect(transport);
    const [{ tools }] = await Promise.all([await mcp.listTools()]);

    console.log("you are connected");
    
    while(true){
      const option = await select({
        message: "What would you like to use",
        choices:["Query","Tools","Exit"],
      });

      switch(option){

        case "Query":
          await handleQuery(tools);
          break;

        case "Tools":
          const toolName = await select({
            message: "Select a tool",
            choices: tools.map((tool: any) => 
              ({ name: tool.annotations?.title || tool.name,
                 value: tool.name,
                 description: tool.description || "No description available"})),
          });

          const tool = tools.find((t: any) => t.name === toolName);
          if (!tool) {
            console.log("Tool not found");
            break;
          }else{
            await handleTool(tool);
          }
          break;

        

        case "Exit":
          console.log("Goodbye!");
          process.exit(0);
          
        default:
          console.log("Invalid option");
          break;
      }
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

async function handleTool(tool: Tool) {
  const args: Record<string, string> = {}; // record creates obj args in key-value pairs 
  for (const [key, value] of Object.entries(tool.inputSchema.properties ?? {})) // inputschema of ob fallback for mpt obj
    {
    args[key] = await input({
      message: `Enter value for ${key} (${(value as {type: string}).type})`,
    });//loops for each params tool neded
  }

  const res = await mcp.callTool({
    name: tool.name,
    arguments: args
  });//call mcp tools for collected args

  console.log((res.content as [{text: string}])[0]?.text);
}


async function handleQuery(tools: Tool[]) {
  const query = await input({
    message: "Enter your query",
  });
// destructure text and toolres from gemini
  const { text, toolResults } = await generateText({
    model: google("gemini-2.0-flash"),
    prompt: query,
    tools: tools.reduce((obj, tool) => {  
      //reduce array of tools to obj ai can understand
      return {
        ...obj,                 //spreads prev tool to new obj
        [tool.name]: {
          description: tool.description,
          parameters: jsonSchema(tool.inputSchema),
        
          execute: async (args: Record<string, any>) => {// defines function to execute tool
            return await mcp.callTool({
              name: tool.name,
              arguments: args
            });
          }
        }
      };
    }, {} as ToolSet)
  });
  
  console.log("Query Response:", text);
  
  if (toolResults && toolResults.length > 0) {
    console.log("\nTool Results:");
    toolResults.forEach((result: any, index: number) => {
      console.log(`\nTool ${index + 1}: ${result.toolName}`);
      console.log(`Arguments:`, JSON.stringify(result.args, null, 2));
      
      // Extract and display the actual tool result content
      if (result.result && result.result.content) {
        console.log(`Result:`);
        result.result.content.forEach((contentItem: any, contentIndex: number) => {
          if (contentItem.type === 'text') {
            console.log(`  ${contentItem.text}`);
          } else {
            console.log(`  Content ${contentIndex + 1}:`, JSON.stringify(contentItem, null, 2));
          }
        });
      } else {
        console.log(`Result:`, JSON.stringify(result.result, null, 2));
      }
    });
  }
}

main();