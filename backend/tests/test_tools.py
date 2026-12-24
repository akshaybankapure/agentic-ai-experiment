import pytest
from app.tools.program_tools import get_program_info
from app.tools.application_tools import check_application_status
from app.tools.deadline_tools import get_deadlines
from app.tools.registry import tool_registry


def test_get_program_info_valid():
    res = get_program_info("MS Computer Science")
    assert res["found"] is True
    assert res["program_name"] == "MS Computer Science"
    assert "2 years" in res["duration"]
    assert "$42,000" in res["tuition"]
    assert "Data Structures" in res["prerequisites"]


def test_get_program_info_alias():
    res = get_program_info("data science")
    assert res["found"] is True
    assert res["program_name"] == "MS Data Science"


def test_get_program_info_invalid():
    res = get_program_info("Nonexistent Program")
    assert res["found"] is False
    assert "No program found" in res["message"]


@pytest.mark.parametrize("query, expected", [
    ("cs", "MS Computer Science"),
    ("MSCS", "MS Computer Science"),
    ("M.S. in Computer Science", "MS Computer Science"),
    ("the Computer Science program", "MS Computer Science"),
    ("computer", "MS Computer Science"),
    ("MS-DS", "MS Data Science"),
    ("Master of Science in Data Science", "MS Data Science"),
    ("mba", "MBA"),
    ("business", "MBA"),
])
def test_program_lookup_accepts_names_and_aliases(query, expected):
    assert get_program_info(query)["program_name"] == expected
    assert get_deadlines(query)["program_name"] == expected


@pytest.mark.parametrize("query", [
    "MS Physics",
    "Economics",
    "BS Mathematics",
    "Kids Education",
    "Political Science",
    "science",
    "ms",
    "s",
    "   ",
    "?",
])
def test_program_lookup_rejects_unrelated_or_ambiguous_names(query):
    assert get_program_info(query)["found"] is False
    assert get_deadlines(query)["found"] is False


def test_check_application_status_app_1042():
    res = check_application_status("APP-1042")
    assert res["found"] is True
    assert res["applicant_name"] == "Alex Chen"
    assert res["program_applied"] == "MS Computer Science"
    assert res["status"] == "Documents Pending"
    assert "transcript" in res["next_step"].lower()


def test_check_application_status_app_1001():
    res = check_application_status("APP-1001")
    assert res["found"] is True
    assert res["applicant_name"] == "Sarah Jenkins"
    assert res["status"] == "Accepted"


def test_check_application_status_invalid():
    res = check_application_status("APP-9999")
    assert res["found"] is False
    assert res["status"] == "Not Found"


def test_get_deadlines_valid():
    res = get_deadlines("MS Computer Science")
    assert res["found"] is True
    assert res["program_name"] == "MS Computer Science"
    assert res["application_deadline"] == "January 15, 2027"
    assert res["document_submission_deadline"] == "February 1, 2027"
    assert res["decision_notification_date"] == "March 15, 2027"


def test_get_deadlines_invalid():
    res = get_deadlines("Invalid Degree")
    assert res["found"] is False


def test_tool_registry_dispatch():
    res = tool_registry.execute("get_program_info", {"program_name": "MBA"})
    assert res["found"] is True
    assert res["program_name"] == "MBA"


def test_tool_registry_unknown_tool():
    res = tool_registry.execute("non_existent_tool", {})
    assert res["found"] is False
    assert "error" in res
