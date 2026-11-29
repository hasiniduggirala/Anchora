# Anchora — AI Investment Analyst⚓
<img width="947" height="514" alt="image" src="https://github.com/user-attachments/assets/a89c8e95-a24a-412e-ba72-2cedbab150ed" />

## Project Overview

Anchora is an AI-powered commercial real estate investment analysis platform that I independently developed during a 36-hour hackathon as part of the CBRE × Project Destined AI in Commercial Real Estate Fellowship. I wanted to go beyond a static document summarizer and build an interactive workspace where investors could explore financial information, understand risks, and question the reasoning behind recommendations.

## Design & Development⚙️

I designed the product around explainability and user control. I used Lovable for AI-assisted frontend development and iteratively refined the interface, navigation, document upload process, and investment workspace. I configured an n8n workflow to extract text from uploaded documents and pass it to an OpenAI-powered investment agent with structured output. I designed the agent's prompt logic to extract facts, evaluate financial information and risks, and explain recommendations. Supabase supports authentication and saved deal data. The exported application also includes an analyst integration using Gemini through Lovable's AI Gateway.

## Key Features

- Document upload and extraction of property and financial information.
- Investment recommendations, risk explanations, and missing-information flags.
- What-if Studio and side-by-side scenario comparisons.
- Ask the OM: questions about the Offering Memorandum.
- AI Analyst: follow-up questions about investment recommendations.
- Personalized investment mandates and saved deals.

## Technologies Used

React • TypeScript • TanStack Start • Tailwind CSS • Recharts • Lovable • n8n • OpenAI • Gemini • Supabase

## Recognition

Anchora received an Honorable Mention in the CBRE Artificial Intelligence in Commercial Real Estate Fellowship.


## Video Demonstration
https://drive.google.com/file/d/1Bj-B7JNUGF0V5ThHLcN_nkyG0IJeHA2j/view?usp=drive_link

## Public Source Snapshot

This repository contains a sanitized snapshot of the AI-assisted application source. Live webhook URLs and the backend project identifier have been replaced with placeholders. The external n8n workflows, hosted database data, and runtime credentials are not included. The snapshot requires independent backend and workflow configuration to run its connected features; it is not a turnkey deployment.
