"""TF-IDF based product search with cosine similarity."""

import re
from collections import defaultdict

from django.db.models import Q
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from apps.products.models import Product
from apps.products.serializers import ProductListSerializer


def _build_product_corpus():
    """Build searchable text corpus from active products."""
    products = list(Product.objects.filter(is_active=True).select_related('category'))
    corpus = []
    for p in products:
        text = ' '.join([
            p.name,
            p.description,
            p.tags or '',
            p.category.name,
            str(p.price),
            str(p.discounted_price or ''),
        ])
        corpus.append(text.lower())
    return products, corpus


def _parse_price_filter(query: str) -> tuple[str, float | None]:
    """Extract price constraints from natural language query."""
    query_lower = query.lower()
    max_price = None

    # "under 50000", "below 50000", "less than 50000"
    match = re.search(r'(?:under|below|less than|max|upto|up to)\s*(?:rs\.?|inr|₹)?\s*(\d+)', query_lower)
    if match:
        max_price = float(match.group(1))

    # "affordable", "cheap", "budget"
    if any(w in query_lower for w in ['affordable', 'cheap', 'budget']):
        max_price = max_price or 10000

    clean_query = re.sub(
        r'(?:under|below|less than|max|upto|up to)\s*(?:rs\.?|inr|₹)?\s*\d+',
        '', query_lower,
    )
    clean_query = re.sub(r'\b(show me|find|search|looking for|i want)\b', '', clean_query).strip()
    return clean_query, max_price


def search_products(query: str, limit: int = 20, request=None) -> list[dict]:
    """
    Natural language product search using TF-IDF and cosine similarity.
    """
    clean_query, max_price = _parse_price_filter(query)
    products, corpus = _build_product_corpus()

    if not products:
        return []

    if max_price:
        filtered = [(p, c) for p, c in zip(products, corpus) if float(p.effective_price) <= max_price]
        if filtered:
            products, corpus = zip(*filtered)
            products, corpus = list(products), list(corpus)

    if not clean_query or len(corpus) == 0:
        results = products[:limit]
    else:
        vectorizer = TfidfVectorizer(stop_words='english', ngram_range=(1, 2))
        tfidf_matrix = vectorizer.fit_transform(corpus + [clean_query])
        similarities = cosine_similarity(tfidf_matrix[-1], tfidf_matrix[:-1]).flatten()
        ranked = sorted(zip(products, similarities), key=lambda x: x[1], reverse=True)
        results = [p for p, score in ranked if score > 0.01][:limit]

    serializer = ProductListSerializer(results, many=True, context={'request': request})
    return serializer.data


def find_similar_products(product_id: int, limit: int = 8, request=None) -> list[dict]:
    """Find similar products using TF-IDF cosine similarity."""
    products, corpus = _build_product_corpus()
    try:
        target_idx = next(i for i, p in enumerate(products) if p.id == product_id)
    except StopIteration:
        return []

    vectorizer = TfidfVectorizer(stop_words='english', ngram_range=(1, 2))
    tfidf_matrix = vectorizer.fit_transform(corpus)
    similarities = cosine_similarity(tfidf_matrix[target_idx], tfidf_matrix).flatten()

    ranked = sorted(
        [(p, s) for i, (p, s) in enumerate(zip(products, similarities)) if i != target_idx],
        key=lambda x: x[1],
        reverse=True,
    )[:limit]

    results = [p for p, _ in ranked]
    return ProductListSerializer(results, many=True, context={'request': request}).data
