import re
from typing import Any, Dict, List, Optional


def _normalize(text: str) -> str:
    """Lowercase text and reduce it to words separated by single spaces ("M.S. CS" -> "ms cs")."""
    return " ".join(re.findall(r"[a-z0-9]+", text.lower().replace(".", "")))


def _contains_phrase(text: str, phrase: str) -> bool:
    """Check whether phrase appears in text as whole words. Both must be normalized."""
    return f" {phrase} " in f" {text} "


class MockUniversityRepository:
    """
    Mock data repository representing the university student information system
    and academic program catalog.
    """

    def __init__(self) -> None:
        self._programs: Dict[str, Dict[str, Any]] = {
            "MS Computer Science": {
                "program_name": "MS Computer Science",
                "duration": "2 years (4 semesters, 36 credits)",
                "tuition": "$42,000 per academic year ($84,000 total estimated tuition)",
                "prerequisites": "Bachelor's degree in Computer Science or related STEM field, minimum 3.0 GPA, coursework in Data Structures, Algorithms, and Discrete Mathematics, and statement of purpose.",
                "application_deadline": "January 15, 2027",
                "document_submission_deadline": "February 1, 2027",
                "decision_notification_date": "March 15, 2027",
                "aliases": ["computer science", "cs", "ms cs", "mscs", "ms in computer science", "master of science in computer science", "ms computer science"]
            },
            "MS Data Science": {
                "program_name": "MS Data Science",
                "duration": "1.5 years (3 semesters, 30 credits)",
                "tuition": "$38,500 per academic year ($57,750 total estimated tuition)",
                "prerequisites": "Bachelor's degree in quantitative field, minimum 3.0 GPA, proficiency in Python or R, coursework in Linear Algebra and Multivariable Calculus.",
                "application_deadline": "February 15, 2027",
                "document_submission_deadline": "March 1, 2027",
                "decision_notification_date": "April 15, 2027",
                "aliases": ["data science", "ds", "ms ds", "msds", "ms in data science", "master of science in data science", "ms data science"]
            },
            "MBA": {
                "program_name": "MBA",
                "duration": "2 years (4 semesters, 48 credits)",
                "tuition": "$54,000 per academic year ($108,000 total estimated tuition)",
                "prerequisites": "Bachelor's degree in any discipline, minimum 2 years of professional work experience, resume, two letters of recommendation, and GMAT or GRE score (waiver eligible).",
                "application_deadline": "December 1, 2026",
                "document_submission_deadline": "December 15, 2026",
                "decision_notification_date": "February 1, 2027",
                "aliases": ["mba", "business administration", "master of business administration"]
            }
        }

        self._applicants: Dict[str, Dict[str, Any]] = {
            "APP-1042": {
                "applicant_id": "APP-1042",
                "applicant_name": "Alex Chen",
                "program_applied": "MS Computer Science",
                "status": "Documents Pending",
                "next_step": "Upload your official undergraduate transcript and proof of English-language proficiency to complete your dossier.",
                "pending_documents": [
                    "Official undergraduate transcript",
                    "Proof of English-language proficiency"
                ]
            },
            "APP-1001": {
                "applicant_id": "APP-1001",
                "applicant_name": "Sarah Jenkins",
                "program_applied": "MS Data Science",
                "status": "Accepted",
                "next_step": "Submit your enrollment deposit of $500 and accept your admission offer via the applicant portal by May 1.",
                "pending_documents": []
            },
            "APP-1088": {
                "applicant_id": "APP-1088",
                "applicant_name": "Marcus Rivera",
                "program_applied": "MBA",
                "status": "Under Review",
                "next_step": "Admissions committee evaluation is currently in progress. Decision notification will be released by February 1, 2027.",
                "pending_documents": []
            }
        }

    def find_program(self, query: str) -> Optional[Dict[str, Any]]:
        q = _normalize(query or "")
        if not q:
            return None

        # The query names a program, by full name or alias, possibly among other words
        for data in self._programs.values():
            if any(_contains_phrase(q, alias) for alias in data["aliases"]):
                return data

        # The query is part of a name, such as "business". Skip words shared by
        # several programs, such as "science", because the match would be a guess.
        partial = [
            data for data in self._programs.values()
            if any(_contains_phrase(alias, q) for alias in data["aliases"])
        ]
        return partial[0] if len(partial) == 1 else None

    def get_all_program_names(self) -> List[str]:
        return list(self._programs.keys())

    def get_applicant(self, applicant_id: str) -> Optional[Dict[str, Any]]:
        if not applicant_id:
            return None
        norm_id = applicant_id.strip().upper()
        return self._applicants.get(norm_id)


# Global singleton repository instance
mock_repository = MockUniversityRepository()
