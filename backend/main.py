from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import yfinance as yf
from apscheduler.schedulers.background import BackgroundScheduler
import pytz
import datetime
import requests


app = FastAPI()
# ✅ ADD THIS CORS BLOCK JUST AFTER app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",     # React dev server
        "http://127.0.0.1:3000"      # Optional - covers both cases
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


latest_data = []  # Stores scheduler output

def get_sp500_tickers():
    """
    Fetch S&P 500 tickers from a maintained GitHub CSV.
    Returns a list of symbols like ['AAPL', 'MSFT', ...]
    """
    url = "https://raw.githubusercontent.com/datasets/s-and-p-500-companies/master/data/constituents.csv"
    try:
        csv = requests.get(url).text
        tickers = [line.split(',')[0] for line in csv.splitlines()[1:] if line]
        return tickers
    except Exception as e:
        print("⚠️ Error fetching tickers:", e)
        return []

def fetch_daily_data():
    global latest_data
    print("🔄 Scheduler running:", datetime.datetime.now())
    tickers = get_sp500_tickers()
    if not tickers:
        print("⚠️ No tickers found.")
        return

    results = []
    for symbol in tickers:
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info
            price = info.get("currentPrice")
            high_52 = info.get("fiftyTwoWeekHigh")
            if price and high_52:
                percent = round((high_52 - price) / high_52 * 100, 2)
                results.append({
                    "symbol": symbol,
                    "current_price": price,
                    "fifty_two_week_high": high_52,
                    "percent_below_high": percent
                })
        except Exception as e:
            print(f"⚠️ Error fetching {symbol}: {e}")

    # Sort by % below 52-week high (descending)
    results.sort(key=lambda x: x["percent_below_high"], reverse=True)
    latest_data = results
    print(f"✅ Collected data for {len(results)} stocks.")

# ✅ Scheduler: run every day at 12 PM Pacific
scheduler = BackgroundScheduler(timezone=pytz.timezone("US/Pacific"))
scheduler.add_job(fetch_daily_data, "cron", hour=12, minute=0)
scheduler.start()

@app.get("/stock/{symbol}")
def stock_info(symbol: str):
    """Get live data for a single stock."""
    try:
        ticker = yf.Ticker(symbol.upper())
        info = ticker.info
        price = info.get("currentPrice")
        high_52 = info.get("fiftyTwoWeekHigh")
        percent = None
        if price and high_52:
            percent = round((high_52 - price) / high_52 * 100, 2)
        return {
            "symbol": symbol.upper(),
            "current_price": price,
            "fifty_two_week_high": high_52,
            "percent_below_high": percent
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/scheduler-data")
def get_scheduler_data():
    """View the latest scheduled S&P 500 data (sorted by % below 52-week high)."""
    return {"count": len(latest_data), "data": latest_data}
fetch_daily_data()#remove after testing
