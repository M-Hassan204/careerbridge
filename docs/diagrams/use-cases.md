# حالات الاستخدام وتدفقات العمل

تعكس الرسومات التالية الأدوار والمسارات التي تظهر في Controllers وApplication services. أسماء حالات قاعدة البيانات مأخوذة من `backend/CareerBridge.Domain/Enums.cs`. توثيق endpoints في [API Reference](../API_REFERENCE_AR.md)، والتفاصيل التجارية في [تحليل النظام](../system-analysis.md).

## صلاحيات الأدوار

```mermaid
flowchart LR
    Visitor[زائر]
    Seeker[باحث عن عمل]
    Recruiter[مسؤول توظيف]
    UniRep[ممثل جامعة]
    Admin[مدير النظام]

    PublicJobs([استعراض الوظائف المنشورة والبحث والفلاتر])
    Register([تسجيل باحث أو مسؤول توظيف])
    Profile([إدارة الملف والتعليم والخبرة والمشاريع والمهارات])
    Resume([إدارة السيرة وتنزيل PDF])
    Apply([التقديم والسحب ومتابعة الحالة])
    Save([إدارة الوظائف المحفوظة])
    UniversityStudent([طلب الارتباط ومراجعة الدعوات والتوصيات])
    Company([إدارة الشركة والفرص])
    Applicant([مراجعة المتقدمين والسير وتحديث الطلبات])
    ReferralReview([مراجعة ترشيحات الجامعة])
    Affiliation([مراجعة ارتباط الطلاب وإزالتهم])
    Recommend([توصية فرصة للطلاب المؤهلين])
    Refer([ترشيح طالب موافق لشركة])
    Moderation([مراجعة الشركات والوظائف])
    Platform([إدارة الحسابات والتصنيفات والمهارات والجامعات])
    Inbox([متابعة الإشعارات وقراءتها])

    Visitor --> PublicJobs
    Seeker --> PublicJobs
    Recruiter --> PublicJobs
    Seeker --> Register
    Recruiter --> Register
    Seeker --> Profile
    Seeker --> Resume
    Seeker --> Apply
    Seeker --> Save
    Seeker --> UniversityStudent
    Seeker --> Inbox
    Recruiter --> Company
    Recruiter --> Applicant
    Recruiter --> ReferralReview
    Recruiter --> Inbox
    UniRep --> Affiliation
    UniRep --> Recommend
    UniRep --> Refer
    UniRep --> Inbox
    Admin --> Moderation
    Admin --> Platform
    Admin --> Inbox
```

## إنشاء طلب تقديم

```mermaid
sequenceDiagram
    actor Student as الباحث
    participant UI as واجهة React
    participant API as JobSeekerController
    participant App as ApplicationsService
    participant DB as SQL Server عبر EF Core
    participant Recruiter as مسؤول التوظيف

    Student->>UI: يقدم على فرصة أو يقبل دعوة ترشيح
    UI->>API: POST /api/v1/seeker/applications أو /referrals/{id}/response
    API->>App: تحقق من المستخدم والملكية وصلاحية الفرصة
    App->>DB: حفظ الطلب وربط السيرة المختارة إن وجدت
    DB-->>App: قيد فريد يمنع طلبًا ثانيًا لنفس الباحث والوظيفة
    App-->>UI: بيانات الطلب
    App->>DB: إنشاء إشعار خاص بالشركة المالكة
    Recruiter->>API: مراجعة المتقدم وتحديث الحالة
    API-->>Student: الحالة والإشعار يظهران في لوحة الباحث
```

## دورة الطلبات

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> UnderReview: مسؤول التوظيف يراجع
    Submitted --> Withdrawn: الباحث يسحب
    UnderReview --> Accepted: مسؤول التوظيف يقبل
    UnderReview --> Rejected: مسؤول التوظيف يرفض
    UnderReview --> Withdrawn: الباحث يسحب قبل القرار النهائي
    Accepted --> [*]
    Rejected --> [*]
    Withdrawn --> [*]
```

الحالات المعرّفة في المجال هي `Submitted`, `UnderReview`, `Accepted`, `Rejected`, `Withdrawn`. انتقالاتها المسموح بها يطبقها `JobApplication` وخدمات الطلب؛ ارجع إليها عند تحديث المسارات.

## طلب ارتباط الجامعة

```mermaid
stateDiagram-v2
    [*] --> NotRequested
    NotRequested --> Pending: الطالب يختار جامعة ويرسل رقم الطالب وموافقة التوصية
    Pending --> Approved: الممثل يوافق
    Pending --> Rejected: الممثل يرفض
    Rejected --> Pending: الطالب يرسل طلبًا جديدًا
    Approved --> NotRequested: إزالة الارتباط تمسح العلاقة والموافقات الحالية
```

الـenum لا يتضمن حالة `Removed`؛ إزالة الارتباط المعتمد تصفر الارتباط إلى `NotRequested`. حالة الموافقة على مشاركة الملف للشركات منفصلة عن موافقة التوصيات.

## ترشيح الجامعة لطالب

```mermaid
stateDiagram-v2
    [*] --> PendingRecruiter: الجامعة ترسل لطالب معتمد وموافق
    PendingRecruiter --> RecruiterDeclined: الشركة ترفض
    PendingRecruiter --> PendingStudent: الشركة تقبل وترسل دعوة داخل التطبيق
    PendingStudent --> StudentDeclined: الطالب يعتذر
    PendingStudent --> StudentAccepted: الطالب يقبل وينشأ طلب تقديم
    StudentAccepted --> [*]
    RecruiterDeclined --> [*]
    StudentDeclined --> [*]
```

الحالات هي `PendingRecruiter`, `RecruiterDeclined`, `PendingStudent`, `StudentDeclined`, `StudentAccepted`. قد يرتبط السجل اختياريًا بطلب التقديم الناتج. لا ترسل المنصة البريد أو push notifications.
