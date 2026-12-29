#Actionableitems, decision, questions
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_mistralai import ChatMistralAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough, RunnableLambda
from langchain_text_splitters import RecursiveCharacterTextSplitter

import os

def get_llm():
    return ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite",google_api_key=os.getenv("GEMINI_API_KEY"),
            temperature=0.3)

def build_chain(system_prompt:str):
    llm = get_llm()
    return(
        RunnablePassthrough() |
        RunnableLambda(lambda x:{"text":x}) |
        ChatPromptTemplate.from_messages([
            ("system",system_prompt),
            ("human","{text}")
        ]) |
        llm |
        StrOutputParser()
    )

def split_transcript(transcript: str) -> list:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size = 3000,
        chunk_overlap = 200
    )
    return splitter.split_text(transcript)


def extract_action_items(transcript:str)->str:
    chain = build_chain(
        "You are an expert meeting analyst. From the meeting transcript, "
        "extract all action items. For each provide:\n"
        "- Task description\n"
        "- Owner (who is responsible)\n"
        "- Deadline (if mentioned, else write 'Not specified')\n\n"
        "Format as a numbered list. If none found say 'No action items found.'"
    )
    action_chunks = split_transcript(transcript)
    split_chunk_actions =  [chain.invoke({"text":action}) for action in action_chunks]
    combined_chunk_action = "\n\n".join(split_chunk_actions)
    return combined_chunk_action


def extract_key_decisions(transcript: str)->str:
    chain = build_chain(
        "You are an expert meeting analyst. From the meeting transcript, "
        "extract all key decisions made. Format as a numbered list. "
        "If none found say 'No key decisions found.'"
    )
    decision_chunks = split_transcript(transcript)
    split_chunk_decisions =  [chain.invoke({"text":decision}) for decision in decision_chunks]
    combined_chunk_decisions = "\n\n".join(split_chunk_decisions)
    return combined_chunk_decisions


def extract_questions(transcript: str)->str:
    chain = build_chain(
        "From the meeting transcript, extract all unresolved questions "
        "or topics needing follow-up. Format as a numbered list. "
        "If none found say 'No open questions found.'"
    )
    question_chunks = split_transcript(transcript)
    split_chunk_question =  [chain.invoke({"text":question}) for question in question_chunks]
    combined_chunk_questions = "\n\n".join(split_chunk_question)
    return combined_chunk_questions