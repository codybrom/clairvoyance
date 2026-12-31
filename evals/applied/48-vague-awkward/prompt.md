---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
I hate calling this but I can't say why. What's wrong with it?

```python
# search.py
def search(index, query, analyzer, page_token, page_size, boost_map, timeout_ms, use_cache):
    terms = analyzer.run(query)
    hits = index.lookup(terms, boost_map, timeout_ms, use_cache)
    start = page_token.offset if page_token else 0
    return hits[start:start + page_size]
```

```python
# help_center.py
from analyzers import StandardAnalyzer
from search import search


def find_articles(index, text):
    return search(index, text, StandardAnalyzer("en"), None, 20, {"title": 2.0}, 500, True)
```

```python
# admin.py
from analyzers import StandardAnalyzer
from search import search


def find_users(index, text):
    return search(index, text, StandardAnalyzer("en"), None, 20, {"title": 2.0}, 500, True)
```
