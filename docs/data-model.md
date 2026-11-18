# EERD وتصميم البيانات والـMapping

## نطاق التصميم

يعكس هذا التصميم نموذج المجال ومخطط SQL Server في التنفيذ الحالي، مع توضيح العلاقات والقيود الأساسية. أسماء `Users` و`Roles` في EERD أسماء منطقية؛ تقابل في SQL Server جداول ASP.NET Identity الفعلية `AspNetUsers` و`AspNetRoles` و`AspNetUserRoles`. قد تتوسع بعض الحقول مع اعتماد متطلبات التشغيل والإنتاج.

## EERD

الرسم الكامل في [diagrams/eerd.mmd](diagrams/eerd.mmd). يلخص هذا القسم العلاقات الأساسية:

- `Users` إلى `JobSeekerProfiles`: واحد إلى صفر/واحد، مع `UserId` فريد.
- `Users` إلى `Companies`: واحد إلى صفر/واحد، مع `OwnerUserId` فريد.
- `Users` إلى `Roles`: متعدد لمتعدد عبر `UserRoles`.
- `Universities` إلى `Users` بصفة ممثل جامعة: متعدد لمتعدد عبر `UniversityRepresentatives`.
- `Universities` إلى `JobSeekerProfiles`: طلب ارتباط يتضمن رقم الطالب الجامعي الفريد داخل الجامعة، وحالة المراجعة، وموافقتين منفصلتين للتوصيات ومشاركة الملف مع الشركات.
- `Universities` و`Jobs` و`JobSeekerProfiles` و`Users` إلى `UniversityStudentReferrals`: ترشيح فردي يحتفظ برد الشركة ودعوة الطالب وطلب التقديم الناتج.
- `Universities` و`Jobs` و`Users` إلى `UniversityRecommendations`: توصية عامة بفرصة للطلاب المعتمدين الذين وافقوا على تلقيها.
- `Companies` إلى `Jobs`: واحد إلى متعدد.
- `Categories` إلى `Jobs`: واحد إلى متعدد.
- `JobSeekerProfiles` إلى `Skills`: متعدد لمتعدد عبر `UserSkills` مع مستوى الإتقان.
- `Jobs` إلى `Skills`: متعدد لمتعدد عبر `JobSkills`.
- `JobSeekerProfiles` إلى `Educations` و`Experiences` و`Resumes` و`JobApplications`: واحد إلى متعدد.
- `Jobs` إلى `JobApplications`: واحد إلى متعدد؛ كل طلب يعود إلى باحث وفرصة.
- `JobSeekerProfiles` إلى `Jobs`: متعدد لمتعدد عبر `SavedJobs`.
- `Users` إلى `UserNotifications`: واحد إلى متعدد؛ كل إشعار يخص مستخدمًا واحدًا ويحتوي حدثًا ورسالة ورابطًا داخليًا وحالة القراءة.

## جدول Mapping المنطقي

| الكيان | الجدول | المفتاح الأساسي | المفاتيح الخارجية والعلاقة | قيود وفهارس رئيسية |
|---|---|---|---|---|
| حساب التطبيق | AspNetUsers (الاسم المنطقي: Users) | Id | — | Email فريد وفق سياسة التسجيل؛ PasswordHash؛ IsSuspended |
| أدوار الحساب | AspNetRoles / AspNetUserRoles | RoleId؛ UserId + RoleId | UserId → AspNetUsers؛ RoleId → AspNetRoles | أدوار JobSeeker وRecruiter وUniversityRepresentative وAdmin |
| الجامعة | Universities | UniversityId | — | اسم وموقع وبيانات تواصل؛ لا تتكرر المؤسسة وفق معيار يعتمد لاحقًا |
| ممثل الجامعة | UniversityRepresentatives | UniversityId + UserId | UniversityId → Universities؛ UserId → AspNetUsers | مفتاح مركب؛ Active يحدد استمرار التفويض |
| ملف الباحث | JobSeekerProfiles | ProfileId | UserId → AspNetUsers؛ UniversityId → Universities اختياري | UserId فريد؛ UniversityStudentId مطلوب لطلب الربط وفريد داخل الجامعة؛ حالة الطلب وأوقاته وملاحظة المراجعة؛ موافقتان منفصلتان |
| الشركة | Companies | CompanyId | OwnerUserId → AspNetUsers | OwnerUserId فريد؛ ReviewStatus محدود؛ فهرس Name |
| التصنيف | Categories | Id `uniqueidentifier` | — | Slug فريد |
| المهارة | Skills | Id `uniqueidentifier` | — | Name فريد |
| مهارة الباحث | UserSkills | ProfileId + SkillId | ProfileId → JobSeekerProfiles؛ SkillId → Skills | مفتاح مركب؛ YearsOfExperience غير سالب |
| الفرصة | Jobs | Id `uniqueidentifier` | CompanyId → Companies؛ CategoryId → Categories | SalaryRange؛ فهارس Status/Category/Location وCompany/Status؛ RowVersion |
| مهارة مطلوبة | JobSkills | JobId + SkillId | JobId → Jobs؛ SkillId → Skills | مفتاح مركب |
| الطلب | JobApplications | Id `uniqueidentifier` | JobId → Jobs؛ ProfileId → JobSeekerProfiles؛ ResumeId → Resumes اختياري | زوج Job/Profile فريد؛ فهرس Profile/Status؛ RowVersion |
| ترشيح فرصة للطلاب | UniversityRecommendations | RecommendationId | UniversityId → Universities؛ JobId → Jobs؛ CreatedByUserId → AspNetUsers | زوج University/Job فريد؛ للفرص المنشورة فقط |
| ترشيح طالب لشركة | UniversityStudentReferrals | Id | UniversityId → Universities؛ JobId → Jobs؛ ProfileId → JobSeekerProfiles؛ CreatedByUserId → AspNetUsers؛ ApplicationId → JobApplications اختياري | زوج Job/Profile فريد؛ الحالة ووقت كل رد؛ الشركة لا ترى الملف إلا بعد موافقة الطالب على مشاركة الترشيح |
| التعليم | Educations | Id `uniqueidentifier` | ProfileId → JobSeekerProfiles | فهرس ProfileId |
| الخبرة | Experiences | Id `uniqueidentifier` | ProfileId → JobSeekerProfiles | فهرس ProfileId |
| السيرة | Resumes | Id `uniqueidentifier` | ProfileId → JobSeekerProfiles | فهرس ProfileId؛ فهرس فريد مشروط لسيرة افتراضية واحدة |
| الفرصة المحفوظة | SavedJobs | ProfileId + JobId | ProfileId → JobSeekerProfiles؛ JobId → Jobs | مفتاح مركب يمنع تكرار الحفظ؛ فهرس ProfileId/SavedAt/JobId للقائمة؛ الحذف يتبع حذف الملف أو الفرصة |
| إشعار المستخدم | UserNotifications | Id | UserId → AspNetUsers | فهرس للمستخدم والتاريخ لعرض القائمة، وفهرس للمستخدم وحالة القراءة؛ يحذف الإشعار عند حذف الحساب |

## قاموس الحقول المختصر

| الجدول | الحقول المهمة | النوع/المعنى |
|---|---|---|
| Users | Email, FirstName, LastName, PasswordHash, IsSuspended, CreatedAt | بيانات الحساب، مع تخزين آمن لكلمة المرور |
| JobSeekerProfiles | Headline, Summary, Location | بيانات الملف المهنية والعامة |
| Universities | Name, Location, ContactEmail | بيانات المؤسسة التعليمية |
| UniversityRepresentatives | UniversityId, UserId, Active | تفويض حساب ممثل الجامعة لإدارة ترشيحات جامعته |
| JobSeekerProfiles (الجامعة) | UniversityId, UniversityStudentId, UniversityAffiliationStatus, UniversityRequestedAt, UniversityReviewedAt, UniversityReviewNote, UniversityRecommendationsConsent, UniversityReferralConsent | رقم الطالب يراجعه ممثل الجامعة ويكون فريدًا ضمنها؛ إزالة الطالب تفصل الملف وتسحب الموافقات، مع بقاء سجل الترشيحات السابقة |
| Companies | Name, WebsiteUrl, Industry, Description, Location, ReviewStatus | بيانات الشركة وحالة مراجعتها |
| Jobs | Title, Description, Location, OpportunityType, WorkMode, Status, MinimumSalary, MaximumSalary, SalaryCurrency, PublishedAt, ClosingAt | تفاصيل الفرصة وحالتها وبيانات العرض |
| JobApplications | Status, CoverLetter, AppliedAt, UpdatedAt, ResumeId | الطلب الحالي ورسالة التقديم والسيرة المرتبطة |
| UniversityRecommendations | UniversityId, JobId, CreatedByUserId, CreatedAt | ترشيح عام لفرصة منشورة للطلاب المعتمدين الذين وافقوا على استقبال توصيات الجامعة |
| UniversityStudentReferrals | UniversityId, JobId, ProfileId, CreatedByUserId, Status, CreatedAt, RecruiterReviewedAt, RecruiterReason, StudentRespondedAt, ApplicationId | ترشيح طالب محدد للشركة، ثم قبول الشركة أو رفضها، ثم قبول الطالب أو اعتذاره؛ قبول الطالب ينشئ طلب تقديم |
| Resumes | Title, ContentJson, PdfStorageKey, IsDefault | محتوى السيرة المنظم ومفتاح الملف المولد |
| UserSkills | Proficiency, YearsOfExperience | بيانات العلاقة بين الملف والمهارة |
| Educations | Institution, Degree, FieldOfStudy, StartDate, EndDate | بيانات تعليم الباحث |
| Experiences | EmployerName, JobTitle, StartDate, EndDate, IsCurrent | بيانات خبرات الباحث |

اقتراح أنواع البيانات عند استخدام SQL Server: معرفات المجال `uniqueidentifier`، أوقات السجل `datetimeoffset`، تواريخ التعليم والخبرة `date`، الرواتب `decimal(12,2)`، والعملات رموز نصية من ثلاثة أحرف. يمكن حفظ محتوى السيرة المنظم في JSON، بينما يفضل حفظ ملف PDF خارج قاعدة البيانات وتخزين مفتاحه في `PdfStorageKey`.

## سياسة الحذف والتكامل المرجعي

- حذف ملف الباحث يحذف مهاراته وتعليمه وخبراته وسيرته وعناصره المحفوظة.
- ملفات الوظائف والشركات والتصنيفات والمهارات المرتبطة بسجلات تاريخية لا تحذف تلقائيًا عند وجود طلبات؛ تستخدم حالة Closed أو Suspended.
- حذف سيرة مرتبطة بطلب يضبط `ResumeId` في الطلب إلى `NULL` مع إبقاء الطلب.
- حذف الفرصة يزيل SavedJobs التابعة لها، لكن يمنع حذف فرصة لها طلبات عبر `Restrict`.
- لا تحذف جامعة لها ملفات طلاب أو ممثلون أو ترشيحات؛ تعطل أو تؤرشف عند الحاجة.
- إشعارات الحساب خاصة بمالكها، وتحذف معه؛ الروابط المخزنة داخلية فقط.
- يحتفظ سجل الترشيح بمرجعه التاريخي؛ ويمكن إخفاؤه أو إلغاؤه وفق سياسة الاحتفاظ التي يعتمدها الفريق.
- عند سحب الطالب موافقته، ينتهي الربط النشط ويُمنع ممثل الجامعة من عرض ملفه أو إرسال ترشيحات جديدة. تحتفظ سجلات الترشيحات السابقة بحالتها لأغراض المتابعة.
- لا يرى ممثل الجامعة إلا حقول الملف الأساسية بعد موافقة الطالب واعتماد الجامعة؛ لا تشمل الصلاحية السير الذاتية أو طلبات التقديم.
- يظهر رقم الطالب الجامعي للطالب وممثلي جامعته فقط، ولا يرسل إلى الشركة أو يظهر في بيانات المتقدمين.
- لا يمكن تحويل الترشيح إلى الشركة دون موافقة الطالب على مشاركة ملفه المهني. لا يُرسل ملف السيرة الذاتية إلى الشركة تلقائيًا؛ يختار الطالب سيرة عند قبول الدعوة.
- إزالة الطالب من الجامعة تمسح رقم الطالب وموافقات الجامعة والارتباط الحالي، وتبقي سجلات الترشيحات السابقة للمتابعة، وتسمح بإرسال طلب ارتباط جديد.

## قيود مقترحة على قاعدة البيانات

1. منع التقديم المكرر عبر Unique Index على `(JobId, JobSeekerProfileId)`.
2. منع وجود أكثر من سيرة افتراضية واحدة للباحث عبر Unique Filtered Index على `JobSeekerProfileId` عندما `IsDefault = 1`.
3. منع راتب أقصى أقل من الراتب الأدنى عندما تكون القيمتان موجودتين.
4. منع قيم الحالات والأنواع خارج القوائم المعرفة.
5. منع تكرار اسم المهارة ورابط التصنيف، وتكرار العلاقة في جداول الربط.
6. RowVersion على Jobs وJobApplications لاكتشاف تحديث متزامن.
7. منع تكرار رقم الطالب داخل الجامعة، ومنع تكرار ترشيح الفرصة نفسها للطالب نفسه؛ ولا يسمح للممثل بترشيح طالب خارج جامعته، أو قبل قبول الجامعة، أو دون موافقة مشاركة الملف.
8. لا يوجد أكثر من ارتباط جامعي نشط واحد لملف الباحث في الوقت نفسه؛ طلب الربط الجديد ينتظر موافقة ممثل الجامعة.
9. لا يستطيع إلا مسؤول الشركة المالكة للفرصة مراجعة الترشيح. قبول الشركة يرسل دعوة داخل التطبيق للطالب، وقبول الطالب ينشئ طلبًا واحدًا للفرصة نفسها.

## قواعد يفرضها منطق النظام

يتحقق النظام من أن السيرة المختارة تخص صاحب الطلب، وأن مسؤول التوظيف يملك الشركة التي تتبعها الفرصة، وأن الشركة معتمدة قبل نشر فرصها. كما يتحقق من تفويض ممثل الجامعة، وموافقتي الطالب المنفصلتين للربط ومشاركة الملف، ونشر الفرصة قبل الترشيح أو التقديم. تُطبق الملكية على API، كما تُقيد قائمة الإشعارات وتعليمها كمقروءة بالمستخدم المسجل.
