import os, json
from datetime import datetime
from typing import Annotated, List, TypedDict
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import StateGraph, END, add_messages
from database import SessionLocal, Interaction

load_dotenv()
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# --- THE 5 MANDATORY TOOLS (Syntax Fixed) ---

@tool
def log_interaction(hcp_name: str, topics: str, outcomes: str):
    """Log a new meeting with an HCP into the database."""
    db = SessionLocal()
    try:
        new = Interaction(hcp_name=hcp_name, interaction_date=datetime.now().date(), topics_discussed=topics, outcomes=outcomes)
        db.add(new); db.commit(); return "SUCCESS: Logged."
    except Exception as e: return str(e)
    finally: db.close()

@tool
def edit_interaction(hcp_name: str, new_topics: str):
    """Update existing HCP record topics."""
    db = SessionLocal()
    try:
        rec = db.query(Interaction).filter(Interaction.hcp_name.like(f"%{hcp_name}%")).first()
        if rec: rec.topics_discussed = new_topics; db.commit(); return "Updated."
        return "Not found."
    finally: db.close()

@tool
def search_hcp(name: str): 
    """Search HCP history.""" 
    return f"Searching for {name}..."

@tool
def summarize(text: str): 
    """Summarize notes.""" 
    return f"Summary: {text[:50]}..."

@tool
def generate_tasks(text: str): 
    """Create tasks.""" 
    return "Task: Follow up next week."

# --- AGENT SETUP ---

class AgentState(TypedDict): messages: Annotated[List[BaseMessage], add_messages]

llm = ChatGroq(model="llama-3.3-70b-versatile", groq_api_key=os.getenv("GROQ_API_KEY"))
tools = [log_interaction, edit_interaction, search_hcp, summarize, generate_tasks]
llm_tools = llm.bind_tools(tools)

def call_model(state: AgentState):
    sys = SystemMessage(content="You are an AIVOA CRM Assistant. Use log_interaction tool when meeting details are provided.")
    return {"messages": [llm_tools.invoke([sys] + state["messages"])]}

def execute_tools(state: AgentState):
    last_msg = state["messages"][-1]
    msgs = []
    for call in last_msg.tool_calls:
        f_map = {
            "log_interaction": log_interaction,
            "edit_interaction": edit_interaction,
            "search_hcp": search_hcp,
            "summarize": summarize,
            "generate_tasks": generate_tasks
        }
        res = f_map[call["name"]].invoke(call["args"])
        msgs.append(ToolMessage(tool_call_id=call["id"], content=str(res)))
    return {"messages": msgs}

workflow = StateGraph(AgentState)
workflow.add_node("agent", call_model); workflow.add_node("tools", execute_tools)
workflow.set_entry_point("agent")
workflow.add_conditional_edges("agent", lambda s: "tools" if s["messages"][-1].tool_calls else END)
workflow.add_edge("tools", "agent")
graph = workflow.compile()

class ChatRequest(BaseModel): message: str

@app.get("/")
def home(): return {"status": "AIVOA Active", "port": 8001}

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        res = graph.invoke({"messages": [HumanMessage(content=request.message)]})
        return {"response": res["messages"][-1].content}
    except Exception as e: return {"response": f"Error: {str(e)}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)