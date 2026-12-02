namespace CareerBridge.Domain;

public enum ReviewStatus { Pending, Approved, Rejected }
public enum JobStatus { Draft, PendingReview, Published, Rejected, Closed }
public enum OpportunityType { Job, Internship }
public enum WorkMode { OnSite, Hybrid, Remote }
public enum ApplicationStatus { Submitted, UnderReview, Accepted, Rejected, Withdrawn }
public enum ProficiencyLevel { Beginner, Intermediate, Advanced, Expert }
public enum Gender { Male, Female }
public enum UniversityAffiliationStatus { NotRequested, Pending, Approved, Rejected }
public enum UniversityReferralStatus { PendingRecruiter, RecruiterDeclined, PendingStudent, StudentDeclined, StudentAccepted }
public enum NotificationType { AffiliationRequestReceived, AffiliationReviewed, AffiliationRemoved, UniversityReferralDecision, UniversityReferralResponse, ApplicationReceived, ApplicationStatusChanged, ApplicationWithdrawn, CompanyReviewResult, JobReviewResult }
