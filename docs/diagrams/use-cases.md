# مخطط حالات الاستخدام

```mermaid
flowchart LR
    Visitor[زائر]
    Seeker[باحث عن عمل]
    Recruiter[مسؤول توظيف]
    UniversityRep[ممثل جامعة]
    Admin[مدير النظام]

    Search([البحث واستعراض الفرص المنشورة])
    Apply([التقديم ومتابعة الحالة])
    Profile([إدارة الملف والمهارات والسيرة])
    Company([إدارة ملف الشركة])
    Jobs([إدارة فرص الشركة])
    ReviewApps([مراجعة طلبات المتقدمين])
    LinkUniversity([ربط الملف الجامعي بموافقة الطالب])
    ReviewAffiliation([مراجعة طلب انضمام الطالب])
    RemoveAffiliation([إزالة طالب معتمد من سجل الجامعة])
    Recommend([ترشيح فرصة للطلاب])
    ReferStudent([ترشيح طالب لشركة])
    ReviewReferral([مراجعة ترشيح الجامعة وإرسال دعوة])
    RespondInvite([قبول أو رفض دعوة المشاركة])
    ViewRecommendation([عرض الترشيحات الخاصة بي])
    SaveJob([حفظ الفرصة أو إزالتها])
    ViewSavedJobs([إدارة قائمة الفرص المحفوظة])
    Notifications([متابعة الإشعارات وقراءة تحديثات الحالة])
    Moderate([مراجعة الشركات والفرص])
    Manage([إدارة المستخدمين والتصنيفات])

    Visitor --> Search
    Seeker --> Search
    Seeker --> Apply
    Seeker --> Profile
    Seeker --> LinkUniversity
    Seeker --> ViewRecommendation
    Seeker --> SaveJob
    Seeker --> ViewSavedJobs
    Seeker --> Notifications
    Seeker --> RespondInvite
    Recruiter --> Company
    Recruiter --> Jobs
    Recruiter --> ReviewApps
    Recruiter --> ReviewReferral
    Recruiter --> Notifications
    UniversityRep --> ReviewAffiliation
    UniversityRep --> RemoveAffiliation
    UniversityRep --> Recommend
    UniversityRep --> ReferStudent
    UniversityRep --> Notifications
    Admin --> Moderate
    Admin --> Manage
    Admin --> Notifications
```

## حالات طلب التقديم

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> UnderReview
    Submitted --> Withdrawn
    UnderReview --> Accepted
    UnderReview --> Rejected
    UnderReview --> Withdrawn
    Accepted --> [*]
    Rejected --> [*]
    Withdrawn --> [*]
```

تفاصيل الشروط والمسارات مكتوبة في قسم حالات الاستخدام وقواعد العمل في [تحليل النظام](../system-analysis.md).

## دورة طلب الارتباط الجامعي

```mermaid
stateDiagram-v2
    [*] --> Pending: الطالب يرسل الطلب ورقمه الجامعي وموافقته
    Pending --> Approved: ممثل الجامعة يعتمد الطلب
    Pending --> Rejected: ممثل الجامعة يرفض الطلب
    Rejected --> Pending: الطالب يعدل الطلب ويعيد إرساله
    Approved --> Removed: الطالب يسحب الارتباط أو الممثل يزيله
    Removed --> Pending: الطالب يطلب ارتباطًا جديدًا
```

## دورة ترشيح طالب لشركة

```mermaid
stateDiagram-v2
    [*] --> RecruiterReview: ممثل الجامعة يرسل ترشيحًا بموافقة الطالب
    RecruiterReview --> RecruiterDeclined: الشركة ترفض الترشيح
    RecruiterReview --> StudentInvited: الشركة تقبل وتصدر دعوة داخل التطبيق
    StudentInvited --> StudentDeclined: الطالب يعتذر
    StudentInvited --> ApplicationCreated: الطالب يقبل؛ ينشأ طلب تقديم واحد
```

قبول الشركة لا ينشئ طلب تقديم نيابة عن الطالب. تفاصيل الصلاحيات والموافقات والاحتفاظ بالتاريخ في [تحليل النظام](../system-analysis.md) و[Mapping](../data-model.md).
