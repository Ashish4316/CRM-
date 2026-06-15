# 🚀 AI-Native Mini CRM for Reaching Shoppers

Built for the **Xeno SDE Internship Assignment**

An AI-powered CRM platform that helps brands identify the right audience, generate personalized campaigns, simulate communication delivery, and analyze campaign performance across multiple channels.

---

# 📌 Problem Statement

Consumer brands need to:

* Organize customer and purchase data
* Identify the right audience
* Generate personalized campaigns
* Reach customers through multiple channels
* Measure campaign effectiveness

This project provides an AI-native CRM that enables marketers to create and launch campaigns using customer behavior and AI-driven insights.

---

# ✨ Features

## Customer Management

* Create Customers
* Search Customers
* Pagination Support
* Customer Metrics Tracking

## Order Management

* Create Orders
* View Customer Orders
* Revenue Aggregation
* Customer Spend Tracking

## AI Audience Segmentation

Create audience segments using natural language.

Example:

```text
Find customers who spent more than ₹10,000 and have not ordered in 60 days.
```

AI converts this request into structured filters and identifies matching customers.

---

## AI Campaign Message Generation

Generate personalized marketing messages using Gemini AI.

Example:

```text
Create a festive campaign for premium customers.
```

Generated Output:

```text
Hi {{name}},

Enjoy an exclusive festive offer available only for our premium customers.
```

---

## Campaign Management

* Create Campaigns
* Select Audience Segments
* Choose Communication Channel
* Launch Campaigns

Supported Channels:

* WhatsApp
* SMS
* Email
* RCS

---

## Channel Service Simulation

A separate service simulates real-world messaging providers.

Supported Events:

* SENT
* DELIVERED
* OPENED
* CLICKED
* FAILED

---

## Callback-Based Event Tracking

The Channel Service asynchronously sends communication events back to the CRM.

The CRM processes callbacks and updates communication state.

---

## Analytics Dashboard

Track campaign performance:

* Total Sent
* Delivered
* Opened
* Clicked
* Failed

---

# 🏗️ System Architecture

```text
                    ┌─────────────────────┐
                    │     Next.js UI      │
                    └──────────┬──────────┘
                               │
                               ▼

                    ┌─────────────────────┐
                    │     CRM Service     │
                    │     Express.js      │
                    └──────────┬──────────┘
                               │
            ┌──────────────────┼──────────────────┐
            │                  │                  │
            ▼                  ▼                  ▼

    ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
    │ PostgreSQL   │   │ Redis Queue  │   │ Gemini AI    │
    └──────────────┘   └──────────────┘   └──────────────┘
                               │
                               ▼

                    ┌─────────────────────┐
                    │  Channel Service    │
                    │     Express.js      │
                    └──────────┬──────────┘
                               │
                               ▼

                    Callback Events
                               │
                               ▼

                    ┌─────────────────────┐
                    │   CRM Receipt API   │
                    └─────────────────────┘
```

---

# 🛠️ Tech Stack

## Frontend

* Next.js
* TypeScript
* Tailwind CSS

## Backend

* Node.js
* Express.js
* TypeScript

## Database

* PostgreSQL
* Prisma ORM

## Queue Processing

* Redis
* BullMQ

## AI

* Gemini API

---

# 📂 Core Modules

## Customer Module

Stores customer information and purchasing behavior.

## Order Module

Tracks customer purchases and updates customer metrics.

## Segment Module

Creates customer audiences based on behavior and attributes.

## Campaign Module

Creates and launches marketing campaigns.

## Communication Module

Tracks communication lifecycle events.

## Analytics Module

Provides campaign performance insights.

---

# 🔄 Communication Lifecycle

```text
Campaign Launch
       │
       ▼

Create Communication Records
       │
       ▼

BullMQ Queue
       │
       ▼

Channel Service
       │
       ▼

Simulated Events

DELIVERED
OPENED
CLICKED
FAILED

       │
       ▼

CRM Callback API
       │
       ▼

Analytics Update
```

---

# 🤖 AI-Native Features

### Natural Language Segmentation

Input:

```text
Find inactive customers who spent more than ₹10,000.
```

Output:

```json
{
  "totalSpend": {
    "operator": ">",
    "value": 10000
  },
  "lastOrderDays": {
    "operator": ">",
    "value": 60
  }
}
```

---

### AI Campaign Copy Generation

Input:

```text
Generate a festive campaign for premium customers.
```

Output:

```text
Hi {{name}},

Enjoy exclusive festive offers available only for premium customers.
```

---

### AI Campaign Copilot

The marketer describes the goal:

```text
I want to re-engage customers inactive for 90 days.
```

The AI:

* Identifies the audience
* Estimates audience size
* Recommends channel
* Generates campaign copy
* Creates campaign preview

---

# 📊 Database Design

Main Entities:

```text
Customer
Order
Segment
Campaign
Communication
CommunicationEvent
```

Relationships:

```text
Customer 1:N Orders

Segment 1:N Campaigns

Campaign 1:N Communications

Communication 1:N CommunicationEvents
```

---

# 🚀 Local Setup

## Install Dependencies

```bash
pnpm install
```

## Configure Environment Variables

Create:

```bash
.env
```

Add:

```env
DATABASE_URL=
REDIS_URL=
GEMINI_API_KEY=
```

## Run Database Migrations

```bash
pnpm prisma migrate dev
```

## Seed Sample Data

```bash
pnpm seed
```

## Start CRM Service

```bash
pnpm dev:crm
```

## Start Channel Service

```bash
pnpm dev:channel
```

## Start Frontend

```bash
pnpm dev:web
```

---

# ☁️ Planned AWS Deployment

The application was designed with cloud deployment in mind.

Proposed AWS Architecture:

* Frontend → AWS Amplify / EC2
* CRM Service → ECS Fargate / EC2
* Channel Service → ECS Fargate / EC2
* PostgreSQL → Amazon RDS
* Redis → Amazon ElastiCache
* Storage → Amazon S3
* Monitoring → CloudWatch

---

# 📈 Scalability Considerations

Implemented:

* Layered Architecture
* Queue-Based Processing
* Asynchronous Communication
* Callback-Based Event Tracking
* Service Separation

Future Improvements:

* Kafka Event Streaming
* Multi-Region Deployment
* Real-Time Analytics
* Advanced Attribution Models
* AI-Powered Channel Optimization

---

# 🎯 Tradeoffs

To maximize depth within the assignment scope, focus was placed on:

* AI-Native Workflows
* Customer Segmentation
* Campaign Lifecycle
* Communication Tracking
* Analytics

The following were intentionally excluded:

* Authentication UI
* Role-Based Access Control
* Billing & Subscription Management
* Advanced Scheduling
* Production Monitoring

---

# 👨‍💻 Author

**Ashish Kumar Yadav**

Lovely Professional University

Xeno SDE Internship Assignment Submission
