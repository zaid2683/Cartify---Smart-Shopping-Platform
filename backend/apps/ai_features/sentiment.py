"""Sentiment analysis using TextBlob and NLTK."""

from textblob import TextBlob


def analyze_sentiment(text: str) -> tuple[str, float]:
    """
    Analyze review sentiment.
    Returns (sentiment_label, polarity_score).
    """
    blob = TextBlob(text)
    polarity = blob.sentiment.polarity  # -1 to 1

    if polarity > 0.1:
        sentiment = 'positive'
    elif polarity < -0.1:
        sentiment = 'negative'
    else:
        sentiment = 'neutral'

    return sentiment, round(polarity, 3)
