# <p align="center">🤖 CampusLoop AI</p>
### <p align="center">AI-Powered Campus Borrowing Platform | Multi-Agent AI System</p>

<p align="center">
  <strong>Discover. Borrow. Share. Simplify.</strong>
</p>
<p align="center">
  A smart campus marketplace powered by a Supervisor-Based Multi-Agent AI System, RAG, and LLM Tool Calling.
</p>

---

## Overview

CampusLoop AI is a full-stack campus borrowing platform where students can discover, borrow, and lend essential items within their institute.

It includes a **Multi-Agent AI Assistant** that understands natural-language requests (English, Hindi, or Hinglish), plans multi-step tasks, performs borrowing operations through secure backend tools, and answers campus policy questions using RAG.

## ✨ Key Features

- 🛍️ **Smart Marketplace** — Browse, search, and filter available campus items with photos and condition details.
- 🔄 **Borrowing Management** — Send, approve, and reject borrowing requests, then complete the return cycle with owner confirmation.
- 📦 **My Listings** — Create, edit, and manage personal listings.
- 🤖 **Multi-Agent AI Assistant** — A supervisor plans the request and delegates it to specialist agents.
- 🗣️ **Assistant Actions** — Borrow one or several items, share your own item, approve or reject requests, return items, and check credits and notifications through chat.
- ✅ **Safe Confirmations** — Sensitive actions such as approve, reject, and confirm return ask for a yes/no confirmation first.
- 💾 **Conversation Memory** — Chat history, selected items, and pending confirmations are stored in PostgreSQL.
- 📚 **RAG-Based Policy Assistant** — Answers grounded only in the uploaded policy document.
- 🪙 **Credits** — Owners earn credits when they confirm a returned item.
- 🔔 **Smart Notifications** — Borrowing updates with unread tracking.
- 🖼️ **Image Upload** — Supabase Storage integration.
- 🔐 **Secure Authentication** — JWT-based authentication and authorization.

---

## 🧠 Multi-Agent Architecture

CampusLoop AI uses **LangChain** and **LangGraph** to coordinate specialized agents through a supervisor-based architecture.

```mermaid
flowchart TD
    A["👤 User Query"] --> M["💾 Chat Memory"]
    M --> B["🧠 Supervisor Agent"]
    M -.->|pending yes/no| C["✅ Confirmation Agent"]
    C -->|confirm| X["⚙️ Execute Action"]
    C -->|other| B
    C -->|cancel| H

    B --> D["🔍 Discovery Agent"]
    B --> E["📦 Lending Agent"]
    B --> F["📚 Policy Agent"]
    B --> G["💬 General Agent"]

    D --> H["⚙️ Finalize"]
    E --> H
    F --> H
    G --> H
    X --> H

    H --> I["✅ Final Response"]

    D -.-> N["Backend Tools"]
    E -.-> N
    N -.-> K[("PostgreSQL")]
    X -.-> K
    F -.-> R["RAG Retrieval"]
    R --> L[("PostgreSQL + pgvector")]
```

### Agent Responsibilities

| Agent | Responsibility |
|---|---|
| 🧠 Supervisor | Understands the request and plans one or more tasks for the specialists |
| ✅ Confirmation | Interprets the user's reply to a pending yes/no question |
| 🔍 Discovery | Lists, searches, and counts available marketplace items |
| 📦 Lending | Borrowing, sharing items, approvals, returns, credits, and notifications |
| 📚 Policy | Answers policy questions using retrieved document context |
| 💬 General | Handles greetings and platform questions, and redirects unrelated topics |

**Execution Flow:** Memory → Supervisor plan → Specialist agents → Finalize → Response.
When a yes/no confirmation is pending, the reply goes to the Confirmation agent first.

### How the Assistant Works

- **LLM-driven routing** — The supervisor decides by meaning, not keywords, so different phrasings and languages reach the right agent.
- **Multi-task requests** — One message can contain several goals, for example listing items and then borrowing one.
- **Tool calling** — Specialists call authenticated backend tools; the user's identity always comes from the JWT, never from the LLM.
- **Confirm before changing data** — Approve, reject, and confirm-return actions are stored as a pending action and run only after the user confirms.
- **Grounded answers** — Item lists, request status, and action results come from live database data.

---

## 📚 RAG Pipeline

The Policy Agent uses Retrieval-Augmented Generation to answer questions from the campus policy PDF. If the retrieved text does not contain the answer, the assistant says so instead of guessing.

```mermaid
flowchart LR
    A["📄 Policy PDF"] --> B["PDF Loader"]
    B --> C["Text Chunking"]
    C --> D["Embedding Model"]
    D --> E[("PostgreSQL + pgvector")]

    F["User Question"] --> G["Query Embedding"]
    G --> H["Similarity Search"]
    E --> H
    H --> I["Retrieved Context"]
    I --> J["Policy Agent"]
    J --> K["Grounded Answer"]
```

The policy document is embedded automatically on the first application start.

---

## 🏗️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Multi-Agent AI | LangGraph, LangChain, Groq LLM API |
| RAG | Sentence Transformers, PyPDFLoader |
| Database | PostgreSQL, pgvector |
| Storage | Supabase Storage |
| Authentication | JWT |
| Development | Git, GitHub |

---

## 📁 Project Structure

```text
CampusLoop-AI/
│
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── Backend/
│   ├── multi_agent/
│   │   ├── Agents.py
│   │   ├── Graph.py
│   │   ├── State.py
│   │   └── rag.py
│   │
│   ├── database/
│   │   ├── connection.py
│   │   └── models.py
│   │
│   ├── security/
│   │   └── auth.py
│   │
│   ├── knowledge_base/
│   │   └── campusloop_policy.pdf
│   │
│   ├── config.py
│   ├── main.py
│   ├── tools.py
│   ├── requirements.txt
│   └── .env
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

- Python 3.10+
- Node.js and npm
- PostgreSQL with the pgvector extension
- Groq API key
- Supabase project with a public storage bucket named `item-images`

### 1. Clone Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd CampusLoop-AI
```

### 2. Database Setup

```sql
CREATE DATABASE campusloop;
```

Tables and the `vector` extension are created automatically when the backend starts.

### 3. Backend Setup

```bash
cd Backend

python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `Backend/.env`:

```env
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@localhost:5432/campusloop

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=your_groq_model_name

JWT_SECRET_KEY=your_long_random_secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

FRONTEND_ORIGINS=["http://localhost:5173"]

SUPABASE_URL=your_supabase_project_url
SUPABASE_SECRET_KEY=your_supabase_secret_key

EMBEDDING_MODEL_NAME=your_sentence_transformers_model
EMBEDDING_DIMENSION=384
POLICY_PDF_PATH=knowledge_base/campusloop_policy.pdf
```

### 4. Start Backend

From the `Backend` directory:

```bash
uvicorn main:app --reload
```

Backend: `http://127.0.0.1:8000`

API Documentation: `http://127.0.0.1:8000/docs`

### 5. Start Frontend

Open a new terminal:

```bash
cd Frontend

npm install

npm run dev
```

Frontend: `http://localhost:5173`

---

## 💬 AI Assistant Examples

```text
🔍 Show me all available items.
🔍 List the top 3 available electronics.

📦 I want to borrow the HP Laptop Charger for 3 days.
📦 Borrow the calculator and the lab coat for 2 days.

🗣️ I want to lend my item.
📋 Show my pending borrowing requests.

✅ Approve all pending requests.
✅ Accept the return request.

🪙 How many credits have I earned in total?
🔔 Show my top 3 unread notifications.
🔔 Mark all my notifications as read.

📚 What happens if I return an item late?
📚 Explain the campus borrowing policy.

🧩 List available books, then tell me the return rules.
```

If a request is missing information, such as the number of days or an item's category, the assistant asks for it before taking action.

---

## 🔐 Security

- JWT-based user authentication.
- The user identity for every assistant action comes from the authenticated session, never from the LLM.
- Server-side authorization: only the item owner can approve a request or confirm a return, and only the borrower can request a return.
- Database row locking prevents an item from being lent twice.
- Sensitive actions require explicit user confirmation.
- The supervisor refuses requests for secrets, hidden prompts, or bypassing permissions.
- Credentials and API keys are managed through environment variables.
- Policy answers are generated only from retrieved document context.

---

## 🚀 Future Enhancements

- Long-term user memory and preferences across conversations.
- Photo upload directly from the chat assistant.
- Due dates, overdue reminders, and return scheduling.
- Agent execution tracing and observability.
- Automated test suite and CI pipeline.
- Advanced RAG evaluation.
- Docker-based deployment.

---

## 👨‍💻 Author

**Shivam Sharma**

B.Tech — Computer Science and Engineering  
Madhav Institute of Technology & Science (MITS), Gwalior

**Project:** CampusLoop AI — Multi-Agent Campus Borrowing Platform

---

<p align="center">
  <strong>Built to make campus resource sharing smarter.</strong>
</p>
