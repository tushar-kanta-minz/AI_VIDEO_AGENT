from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.runnables import RunnablePassthrough,RunnableLambda
from dotenv import load_dotenv
from pathlib import Path
import os
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path, override=True)


def get_Llm():
    key = os.getenv("GEMINI_API_KEY")
    print("Loaded key:", f"{key[:4]}...{key[-4:]}" if key else None)
    return ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite",
        google_api_key=key,
        temperature=0.3)

def split_transcript(transcript: str) -> list:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size = 3000,
        chunk_overlap = 200
    )

    return splitter.split_text(transcript)

def summarize(transcript: str) -> str:
    llm = get_Llm()
    #creating prompt which will basically send with the transcript according to the trascription work does
    map_prompt = ChatPromptTemplate.from_messages(
        [
            ("system","Summarize this portion of a meeting transcript concisely."),
            ("human","{text}"),
        ]
    )

    map_cahin = map_prompt | llm | StrOutputParser()
    #WE CAN PASS OUR TRANSCRIPT INSIDE THE CHAIN ONLY AFTER CREATING AGAIN CHUNKS OF THESE TRANSCRIPT BECOZ A TRANSCRIPT CAN BE OF LARGE SIZE AND CONTEXT WINDOW OF ai 

    chunks = split_transcript(transcript)
    chunk_summaries = [map_cahin.invoke({"text":chunk}) for chunk in chunks]
    combined_summaries = "\n\n".join(chunk_summaries)
    combined_summary_prompt = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                "You are an expert meeting summarizer. Combine these partial summaries "
                "into one final professional meeting summary in bullet points.",
            ),
            ("human","{text}"),
        ]
    )

    combined_summary_chain = (
        RunnablePassthrough() |
        RunnableLambda(lambda x:{"text":x}) |
        combined_summary_prompt |
        llm |
        StrOutputParser()
    )

    return combined_summary_chain.invoke(combined_summaries)

#finally generate a valid title of the summary to handle
def generate_title(transcript : str) -> str:
    llm = get_Llm()

    title_prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            "Based on the meeting transcript, generate a short professional meeting title"
            "(max 8 words). Only return the title, nothing else.",
        ),
        ("human","{text}"),
    ])

    title_chain = (
        RunnablePassthrough() |
        RunnableLambda(lambda x: {"text":x}) |
        title_prompt |
        llm |
        StrOutputParser()
    )

    return title_chain.invoke(transcript[:2000]) #pass only the first 2000 words into the model suffiecient to make a summary
