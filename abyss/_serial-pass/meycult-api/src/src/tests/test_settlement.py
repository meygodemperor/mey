"""Pure parimutuel math check (mirrors settle_quest distribution logic)."""


def parimutuel(winners, losers, fee_bps=500):
    winning_pool = sum(winners)
    losing_pool = sum(losers)
    if winning_pool == 0 or losing_pool == 0:
        return {"refund": True, "fee": 0}
    fee = losing_pool * fee_bps / 10000
    distributable = losing_pool - fee
    payouts = [stake + distributable * (stake / winning_pool) for stake in winners]
    return {"fee": fee, "payouts": payouts, "total_paid": sum(payouts)}


def test_basic_parimutuel():
    # winners staked 100 total, losers 100 total, 5% fee
    r = parimutuel([100], [100])
    assert r["fee"] == 5.0
    # single winner gets stake(100) + 95 = 195
    assert abs(r["payouts"][0] - 195.0) < 1e-9


def test_split_among_winners():
    r = parimutuel([60, 40], [200])
    assert r["fee"] == 10.0
    distributable = 190.0
    assert abs(r["payouts"][0] - (60 + distributable * 0.6)) < 1e-9
    assert abs(r["payouts"][1] - (40 + distributable * 0.4)) < 1e-9
    # treasury keeps exactly the fee
    assert abs((sum([60, 40]) + sum([200])) - r["total_paid"] - r["fee"]) < 1e-9


def test_no_losers_refund():
    r = parimutuel([100], [])
    assert r["refund"] is True
    assert r["fee"] == 0


def test_no_winners_refund():
    r = parimutuel([], [100])
    assert r["refund"] is True
