import yt_dlp
from pydub import AudioSegment
import os

DOWNLOAD_DIR = 'downloads'
os.makedirs(DOWNLOAD_DIR,exist_ok=True)

def download_youtube_audio(url: str) -> str:
    output_path=os.path.join(DOWNLOAD_DIR,"%(titkle)s.%(ext)s")
    ydl_opts = {
        "format":"bestaudio/best",
        "outtmpl":output_path,
        "postprocessors": [
            {
                "key":"FFmpegExtractAudio",
                "preferredcodec":"wav",
                "preferredquality":"192",
            }
        ],
        "quiet":True,
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl: #with it is a just a keyword , which ensures the function like network connections, database sessions are properly setup and cleaned up afterward
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info).replace(".webm",".wav").replace(".m4a",".wav")
    return filename


def convert_to_wav(input_path: str) ->str:
    """Convert any audio/video file to WAV format using pydub."""
    output_path = os.path.splitext(input_path)[0] + "_converted.wav" #splitext --> splits the download path from the point like(.mp4)
    audio = AudioSegment.from_file(input_path)
    audio = audio.set_channels(1).set_frame_rate(16000) #16khz
    audio.export(output_path, format="wav")
    return output_path


#convert video into chunks ---> if the video size is large like--> 50 minute video
def chunk_audio(wav_path:str, chunk_minutes:int=10) -> list:
    audio = AudioSegment.from_wav(wav_path)
    chunk_ms = chunk_minutes * 60 * 1000
    chunks = []
    for i,start in enumerate(range(0,len(audio),chunk_ms)):
        chunk = audio[start : start + chunk_ms]
        chunk_path = f"{wav_path}_chunk_{i}.wav"
        chunk.export(chunk_path, format="wav")
        chunks.append(chunk_path)

    return chunks
#finally we got the the audio chunk data---> can sent to AI

def process_input(source: str)->str:
    if source.startswith("http://") or source.startswith("https://"):
        print("Detected YouTube URl. Downloading audio...")
        wav_path = download_youtube_audio(source)

    else:
        print("Detected local file. Converting to WAV ...")
        wav_path = convert_to_wav(source)
    print("Chunking Audio...")
    chunks = chunk_audio(wav_path)
    print(f"Audio ready - {len(chunks)} chunk(s) craeted")
    return chunks