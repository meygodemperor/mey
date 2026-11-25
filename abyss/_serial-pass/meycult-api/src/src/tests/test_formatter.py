from src.polymarket.formatter import parse_market_odds


def test_parse_binary_market():
    market = {
        "outcomes": '["Yes", "No"]',
        "outcomePrices": '["0.62", "0.38"]',
        "volumeNum": 1000,
        "endDate": "2026-12-31T23:59:59Z",
    }
    odds = parse_market_odds(market)
    assert odds is not None
    assert odds["yes_probability"] == 62
    assert odds["no_probability"] == 38
    assert odds["volume"] == 1000
    assert odds["closes_in"] == "2026-12-31T23:59:59Z"


def test_parse_reversed_outcomes():
    market = {
        "outcomes": '["No", "Yes"]',
        "outcomePrices": '["0.30", "0.70"]',
        "volumeNum": 500,
    }
    odds = parse_market_odds(market)
    assert odds is not None
    assert odds["yes_probability"] == 70
    assert odds["no_probability"] == 30


def test_skip_multi_outcome():
    market = {
        "outcomes": '["Trump", "Biden", "Other"]',
        "outcomePrices": '["0.5", "0.3", "0.2"]',
        "volumeNum": 1000,
    }
    assert parse_market_odds(market) is None


def test_skip_unparseable():
    assert parse_market_odds({"outcomes": "", "outcomePrices": ""}) is None
    assert parse_market_odds({}) is None


def test_fallback_end_date():
    market = {"outcomes": '["Yes","No"]', "outcomePrices": '["0.5","0.5"]', "volumeNum": 0}
    odds = parse_market_odds(market, fallback_end_date="2027-01-01T00:00:00Z")
    assert odds["closes_in"] == "2027-01-01T00:00:00Z"
