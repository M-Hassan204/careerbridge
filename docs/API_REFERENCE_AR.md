# مرجع واجهات Career Bridge

هذا المرجع ملخص للمسارات المسجلة في Controllers بتاريخ 2026-12-02. العقد التفصيلي للمدخلات والاستجابات في `backend/CareerBridge.Application/Contracts/ApiContracts.cs`، والعملاء المقابلون في `frontend/src/api/`. كل المسارات تبدأ بـ`/api/v1` ما لم يذكر خلاف ذلك. `${id}` معرف GUID. الحماية المذكورة تُفرض في الـAPI؛ حماية صفحات الواجهة وحدها ليست بديلًا.

## مصادقة وصحة الخدمة

| Method | Path | الوصول | الاستخدام |
|---|---|---|---|
| GET | `/health/live` | عام | فحص أن العملية تستجيب. |
| GET | `/health/ready` | عام | فحص اتصال قاعدة البيانات؛ يرجع 503 عند عدم توفرها. |
| GET | `/openapi/v1.json` | Development فقط | مواصفة OpenAPI. |
| GET | `/api/v1/auth/csrf` | عام | إصدار token للطلبات المغيرة. |
| POST | `/api/v1/auth/register/job-seeker` | عام | تسجيل باحث. |
| POST | `/api/v1/auth/register/recruiter` | عام | تسجيل مسؤول توظيف وإنشاء الشركة الأولية. |
| POST | `/api/v1/auth/login` | عام | بدء جلسة cookie. |
| POST | `/api/v1/auth/logout` | عام | إنهاء الجلسة. |
| GET | `/api/v1/auth/me` | مسجل | المستخدم وأدواره. |
| GET/PUT | `/api/v1/auth/account` | مسجل | قراءة وتعديل بيانات الحساب. |
| POST | `/api/v1/auth/change-password` | مسجل | تغيير كلمة المرور. |

## فرص عامة

كل المسارات هنا عامة، وتعرض الفرص المؤهلة للنشر فقط؛ توصيات المهارات تتطلب دور JobSeeker.

| Method | Path |
|---|---|
| GET | `/api/v1/jobs` |
| GET | `/api/v1/jobs/{id}` |
| GET | `/api/v1/jobs/categories` |
| GET | `/api/v1/jobs/skills?categoryId=` |
| GET | `/api/v1/jobs/universities` |
| GET | `/api/v1/jobs/recommendations/skills` (JobSeeker) |

## الباحث عن عمل (`JobSeeker`)

| Method | Path | الاستخدام |
|---|---|---|
| GET/PUT | `/api/v1/seeker/profile` | الملف ومعلومات ارتباط الجامعة وموافقاته. |
| GET/POST | `/api/v1/seeker/education` | قراءة التعليم أو إضافته. |
| PUT/DELETE | `/api/v1/seeker/education/{id}` | تعديل/حذف سجل تعليم يملكه. |
| GET/POST | `/api/v1/seeker/experience` | قراءة الخبرة أو إضافتها. |
| PUT/DELETE | `/api/v1/seeker/experience/{id}` | تعديل/حذف الخبرة. |
| GET/POST | `/api/v1/seeker/projects` | قراءة المشاريع أو إضافتها. |
| PUT/DELETE | `/api/v1/seeker/projects/{id}` | تعديل/حذف المشروع. |
| GET/PUT | `/api/v1/seeker/skills` | المهارات وبيانات الاستبدال الكامل. |
| GET/POST | `/api/v1/seeker/applications` | طلباتي أو التقديم. |
| POST | `/api/v1/seeker/applications/{id}/withdraw` | سحب الطلب وفق قواعد الخدمة. |
| GET | `/api/v1/seeker/saved-jobs?page=&pageSize=` | المحفوظات مع حالة إتاحة الفرصة. |
| PUT/DELETE | `/api/v1/seeker/saved-jobs/{jobId}` | حفظ أو إزالة محفوظ. |
| GET/POST | `/api/v1/seeker/resumes` | قائمة السير أو إنشاء سيرة بمحتوى منظم. |
| PUT/DELETE | `/api/v1/seeker/resumes/{id}` | تعديل أو حذف السيرة. |
| POST | `/api/v1/seeker/resumes/{id}/default` | جعل السيرة افتراضية. |
| GET | `/api/v1/seeker/resumes/{id}/pdf?lang=ar\|en` | تنزيل PDF مملوك للباحث. |
| GET | `/api/v1/seeker/recommendations/university` | توصيات الجامعة لهذا الطالب. |
| GET | `/api/v1/seeker/referrals` | ترشيحات الشركة وحالة الدعوة. |
| POST | `/api/v1/seeker/referrals/{referralId}/response` | قبول الدعوة أو الاعتذار؛ القبول قد ينشئ التقديم. |

## مسؤول التوظيف (`Recruiter`)

| Method | Path | الاستخدام |
|---|---|---|
| GET/PUT | `/api/v1/recruiter/company` | عرض أو تعديل الشركة المملوكة. |
| GET/POST | `/api/v1/recruiter/jobs` | وظائف الشركة أو إنشاء فرصة. |
| GET/PUT | `/api/v1/recruiter/jobs/{id}` | تفاصيل فرصة أو تعديلها. |
| POST | `/api/v1/recruiter/jobs/{id}/submit` | إرسال الفرصة للمراجعة. |
| POST | `/api/v1/recruiter/jobs/{id}/close` | إغلاق الفرصة. |
| GET | `/api/v1/recruiter/jobs/{jobId}/applicants?page=&pageSize=&status=` | المتقدمون لفرصة يملكها. |
| PATCH | `/api/v1/recruiter/applications/{applicationId}/status` | تحديث حالة طلب. |
| GET | `/api/v1/recruiter/applications/{applicationId}/profile` | الملف المرتبط بطلب الشركة. |
| GET | `/api/v1/recruiter/applications/{applicationId}/resume?lang=ar\|en` | تنزيل سيرة صاحب الطلب. |
| GET | `/api/v1/recruiter/university-referrals?page=&pageSize=&status=` | ترشيحات الجامعات للشركة. |
| PATCH | `/api/v1/recruiter/university-referrals/{referralId}` | قبول/رفض الترشيح. |

## ممثل الجامعة (`UniversityRepresentative`)

| Method | Path |
|---|---|
| GET | `/api/v1/university/me` |
| GET | `/api/v1/university/students?status=&page=&pageSize=` |
| PATCH/DELETE | `/api/v1/university/students/{profileId}/affiliation` |
| GET/POST | `/api/v1/university/recommendations` |
| DELETE | `/api/v1/university/recommendations/{id}` |
| GET/POST | `/api/v1/university/referrals` |

## مدير النظام (`Admin`)

| Method | Path |
|---|---|
| GET | `/api/v1/admin/overview` |
| GET | `/api/v1/admin/companies/pending?page=&pageSize=` |
| POST | `/api/v1/admin/companies/{id}/review` |
| GET | `/api/v1/admin/jobs/pending?page=&pageSize=` |
| GET | `/api/v1/admin/jobs/{id}` |
| POST | `/api/v1/admin/jobs/{id}/review` |
| GET | `/api/v1/admin/users?search=&page=&pageSize=` |
| PATCH | `/api/v1/admin/users/{id}/suspension` |
| GET/POST | `/api/v1/admin/categories` |
| PUT | `/api/v1/admin/categories/{id}` |
| GET/POST | `/api/v1/admin/skills` |
| PUT | `/api/v1/admin/skills/{id}` |
| GET/POST | `/api/v1/admin/universities` |
| PUT | `/api/v1/admin/universities/{id}` |
| POST | `/api/v1/admin/university-representatives` |

## الإشعارات (أي دور مسجل)

| Method | Path |
|---|---|
| GET | `/api/v1/notifications?page=&pageSize=` |
| POST | `/api/v1/notifications/{id}/read` |
| POST | `/api/v1/notifications/read-all` |

## سلوك النقل والأمان

- جلسة الدخول cookie HTTP-only، والعميل يضمّن credentials في fetch.
- كل طلب يغير البيانات يحمل `X-CSRF-TOKEN`؛ يحصل العميل عليه من `/auth/csrf` ويجدده إذا فشل التحقق.
- CORS يسمح فقط بالأصول المطلقة المدرجة في `Cors:Origins` مع credentials؛ لا يسمح wildcard.
- ردود الأخطاء من API تكون `ProblemDetails`؛ العملية الناجحة دون محتوى ترجع 204، وعمليات الإنشاء تعيد 201 في الـcontrollers المعنية.
- العملاء الموافقون معرفون في `frontend/src/api/`; يجب تحديث هذا المرجع عند تعديل Controller أو عقد `ApiContracts.cs`.
