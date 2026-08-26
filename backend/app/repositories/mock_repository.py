from typing import Any, Dict, List, Optional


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
                "aliases": ["computer science", "cs", "ms cs", "ms in computer science", "master of science in computer science", "ms computer science"]
            },
            "MS Data Science": {
                "program_name": "MS Data Science",
                "duration": "1.5 years (3 semesters, 30 credits)",
                "tuition": "$38,500 per academic year ($57,750 total estimated tuition)",
                "prerequisites": "Bachelor's degree in quantitative field, minimum 3.0 GPA, proficiency in Python or R, coursework in Linear Algebra and Multivariable Calculus.",
                "application_deadline": "February 15, 2027",
                "document_submission_deadline": "March 1, 2027",
                "decision_notification_date": "April 15, 2027",
                "aliases": ["data science", "ds", "ms ds", "ms in data science", "master of science in data science", "ms data science"]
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
        if not query:
            return None
        q = query.strip().lower()
        
        # Direct match on key
        for name, data in self._programs.items():
            if name.lower() == q:
                return data
                
        # Match against aliases or substring
        for data in self._programs.values():
            if q in data["aliases"]:
                return data
            for alias in data["aliases"]:
                if alias in q or q in alias:
                    return data
        return None

    def get_all_program_names(self) -> List[str]:
        return list(self._programs.keys())

    def get_applicant(self, applicant_id: str) -> Optional[Dict[str, Any]]:
        if not applicant_id:
            return None
        norm_id = applicant_id.strip().upper()
        return self._applicants.get(norm_id)


# Global singleton repository instance
mock_repository = MockUniversityRepository()
