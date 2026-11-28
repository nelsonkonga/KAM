import os

os.environ["VIABILITY_KEY"] = "secret"

from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def post(payload, key="secret"):
    return client.post("/viability", json=payload, headers={"X-Viability-Key": key})


def test_health_and_auth():
    assert client.get("/health").status_code == 200
    refused = post({"T": 10, "students": [], "groups": []}, key="nope")
    assert refused.status_code == 401


def test_shared_student_is_five():
    body = post({
        "T": 10,
        "students": [{"id": 1, "booked": 0}],
        "groups": [
            {"id": 10, "members": [1], "d": 2},
            {"id": 11, "members": [1], "d": 2},
        ],
    }).json()
    assert body["maxMeetings"] == 5
    assert body["exact"] is True


def test_disjoint_groups_are_five():
    body = post({
        "T": 10,
        "students": [{"id": 1, "booked": 0}, {"id": 2, "booked": 0}],
        "groups": [
            {"id": 10, "members": [1], "d": 3},
            {"id": 11, "members": [2], "d": 4},
        ],
    }).json()
    assert body["maxMeetings"] == 5
    assert body["exact"] is True


def test_chain_skips_the_middle_group():
    body = post({
        "T": 4,
        "students": [{"id": 1, "booked": 0}, {"id": 2, "booked": 0}],
        "groups": [
            {"id": 1, "members": [1], "d": 1},
            {"id": 2, "members": [1, 2], "d": 1},
            {"id": 3, "members": [2], "d": 1},
        ],
    }).json()
    assignment = {item["id"]: item["x"] for item in body["perGroup"]}
    assert body["maxMeetings"] == 8
    assert assignment == {1: 4, 2: 0, 3: 4}
    assert body["exact"] is True


def test_saturation_ratio_uses_booked_blocks():
    body = post({
        "T": 10,
        "students": [{"id": 7, "booked": 8}],
        "groups": [{"id": 1, "members": [7], "d": 2}],
    }).json()
    assert body["saturation"] == [{"studentId": 7, "ratio": 0.8}]
