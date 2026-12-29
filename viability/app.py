import os
import time

import numpy as np
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from scipy.optimize import Bounds, LinearConstraint, milp

app = FastAPI()
def shared_key() -> str:
    return os.environ.get("VIABILITY_KEY", "")
MAX_STUDENTS = 500
MAX_GROUPS = 100


class StudentIn(BaseModel):
    id: int
    booked: int = Field(ge=0)


class GroupIn(BaseModel):
    id: int
    members: list[int]
    d: int


class RequestIn(BaseModel):
    T: int = Field(ge=0)
    students: list[StudentIn]
    groups: list[GroupIn]


def solve(payload: RequestIn) -> dict:
    ids = [student.id for student in payload.students]
    if len(ids) != len(set(ids)):
        raise HTTPException(status_code=400, detail="duplicate_student")
    group_ids = [group.id for group in payload.groups]
    if len(group_ids) != len(set(group_ids)):
        raise HTTPException(status_code=400, detail="duplicate_group")
    if len(payload.students) > MAX_STUDENTS or len(payload.groups) > MAX_GROUPS:
        raise HTTPException(status_code=400, detail="too_large")
    for group in payload.groups:
        if group.d <= 0:
            raise HTTPException(status_code=400, detail="invalid_duration")

    active = [group for group in payload.groups if group.members]
    started = time.perf_counter()
    if payload.T == 0 or not active:
        assignment = {group.id: 0 for group in payload.groups}
        return _response(0, assignment, payload, True, started)

    member_sets = [set(group.members) for group in active]
    durations = np.array([group.d for group in active], dtype=float)
    rows = []
    for student in payload.students:
        row = [float(group.d) if student.id in members else 0.0 for group, members in zip(active, member_sets)]
        if any(row):
            rows.append(row)
    if not rows:
        assignment = {group.id: 0 for group in payload.groups}
        return _response(0, assignment, payload, True, started)

    matrix = np.array(rows, dtype=float)
    constraint = LinearConstraint(matrix, lb=np.full(len(rows), -np.inf), ub=np.full(len(rows), float(payload.T)))
    result = milp(
        c=-np.ones(len(active)),
        constraints=constraint,
        integrality=np.ones(len(active)),
        bounds=Bounds(0, np.inf),
        options={"time_limit": 5.0},
    )
    exact = int(result.status) == 0
    if result.x is None:
        assignment = {group.id: 0 for group in payload.groups}
        return _response(0, assignment, payload, False, started)
    values = [int(round(value)) for value in result.x]
    for row, value_row in zip(rows, matrix):
        if float(np.dot(row, values)) > payload.T + 1e-6:
            raise HTTPException(status_code=500, detail="infeasible_result")
    assignment = {group.id: 0 for group in payload.groups}
    for group, value in zip(active, values):
        assignment[group.id] = value
    total = sum(assignment.values())
    return _response(total, assignment, payload, exact, started)


def _response(total: int, assignment: dict, payload: RequestIn, exact: bool, started: float) -> dict:
    saturation = []
    if payload.T == 0:
        saturation = [{"studentId": student.id, "ratio": 0.0} for student in payload.students]
    else:
        saturation = [
            {"studentId": student.id, "ratio": student.booked / payload.T}
            for student in payload.students
        ]
    return {
        "maxMeetings": total,
        "perGroup": [{"id": group_id, "x": value} for group_id, value in assignment.items()],
        "saturation": saturation,
        "exact": exact,
        "computedInMs": int((time.perf_counter() - started) * 1000),
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/viability")
def viability(payload: RequestIn, x_viability_key: str | None = Header(default=None)):
    if not shared_key() or x_viability_key != shared_key():
        raise HTTPException(status_code=401, detail="unauthorized")
    return solve(payload)
