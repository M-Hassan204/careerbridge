# وثائق Career Bridge

تجمع هذه المساحة أدلة فهم النظام، ومواصفات المنتج، وتحليل الأعمال، وتصميم البيانات، والرسومات، وخطة المشروع. ابدأ بـ[دليل المشروع العربي](PROJECT_GUIDE_AR.md) لفهم الكود والمسارات العملية، ثم استخدم هذا الفهرس للوصول إلى التفاصيل. تعليمات التشغيل والفحوصات في [README الرئيسي](../README.md).

## ملفات التسليم

- [توثيق Career Bridge بالعربية](CAREER_BRIDGE_DOCUMENTATION_AR.md) و[نسخة Word](CAREER_BRIDGE_DOCUMENTATION_AR.docx) - شرح النظام ومساراته ولقطات الواجهة الفعلية.
- [Career Bridge documentation in English](CAREER_BRIDGE_DOCUMENTATION_EN.md) and [Word version](CAREER_BRIDGE_DOCUMENTATION_EN.docx) - project overview, setup, and runtime screenshots.

- [وثيقة مواصفات متطلبات البرمجيات SRS بصيغة Word](Career_Bridge_SRS_AR.docx) - تشمل أعضاء الفريق والمتطلبات الوظيفية وغير الوظيفية.
- [مصدر SRS بصيغة Markdown](Career_Bridge_SRS_AR.md) - نسخة قابلة للمراجعة والتعديل.
- [مواصفات SRS بالإنجليزية بصيغة Markdown](Career_Bridge_SRS_EN.md) و[Word](Career_Bridge_SRS_EN.docx) - نسخة إنجليزية متوافقة مع المتطلبات العربية وملحق التنفيذ.
- [تحليل النظام بصيغة Word](Career_Bridge_System_Analysis_AR.docx) - نسخة التسليم والمناقشة.
- [تحليل النظام بصيغة Markdown](system-analysis.md) - النسخة النصية القابلة للتعديل والمراجعة.
- [تصميم البيانات وMapping](data-model.md) - الكيانات والمفاتيح والعلاقات والقيود المقترحة.
- [EERD](diagrams/eerd.mmd) - مخطط Mermaid للعلاقات.
- [مخطط حالات الاستخدام](diagrams/use-cases.md) - أدوار المستخدمين ومساراتهم الرئيسية.
- [الخطة العربية الأصلية](Career_Bridge_Plan_AR.md) و[الخطة الإنجليزية](Career_Bridge_Plan_EN.md).
- [دليل فهم المشروع للمطورين](PROJECT_GUIDE_AR.md) - خريطة المستودع والتدفق من الواجهة إلى التخزين وخطوات التشغيل.
- [مرجع API](API_REFERENCE_AR.md) - جميع المسارات المسجلة والأدوار وطرق النقل.
- [نظرة معمارية تفاعلية](../.archify/architecture-overview-20261202/architecture-overview.html) - رسم مبني على شواهد الكود.

## نطاق الوثائق وعلاقتها بالتنفيذ

الـSRS وتحليل النظام وخطتا المشروع تصف نطاق الـMVP وتوقعاته. أما تفاصيل ما هو موجود فعلًا في الكود، فمرجعها دليل المشروع و`README.md` و`PRODUCT.md` والكود وEF migrations. عند التعارض، ميّز بين المتطلب المخطط والسلوك المنفذ ولا تعرض المخطط كأنه حقيقة تشغيلية.

تصف ملفات EERD وMapping نموذج EF الحالي بدرجات تفصيل مختلفة؛ راجع الكيانات الفعلية وقيودها في `CareerBridgeDbContext` و`EntityConfigurations.cs` وملفات migrations عند إجراء تغيير على قاعدة البيانات.

## إعداد التطبيق الحالي

دليل التشغيل هو [README الرئيسي](../README.md)، وفيه المتطلبات، وإعداد SQL Server، ومتغيرات الاتصال والإدارة، وإنشاء قاعدة البيانات بالـmigration، وتشغيل الـAPI والواجهة، وأوامر التحقق. الحسابات المحلية تتغير حسب قاعدة البيانات وإعدادات التشغيل؛ لا تعتمد على لقطة حسابات ثابتة ولا تحفظ كلمات مرور في الوثائق.

- المتطلبات: .NET 10، وNode.js 22.12 أو أحدث، وSQL Server 2022 أو Azure SQL (أو Docker لتشغيل SQL محليًا).
- API محليًا: `http://localhost:5018`، والواجهة عبر Vite: `http://localhost:5173`.
- migration: `dotnet tool restore` ثم `dotnet tool run dotnet-ef database update --project backend/CareerBridge.Infrastructure --startup-project backend/CareerBridge.Api`.
- الفحوصات: أوامر البناء وlint وtypecheck للواجهة موثقة في قسم **Checks** بالـREADME الرئيسي. لا يحتوي الحل الحالي على مشروع اختبارات متعقب؛ لا تفترض أن سيناريوهات الخطط اختبارات منفذة.
- حدود الـMVP: يشمل المفضلة وصندوق الإشعارات داخل التطبيق؛ ولا يشمل البريد أو الإشعارات الفورية الخارجية أو المحادثات أو توصيات الذكاء الاصطناعي. تداخل المهارات معلومة تفسيرية حتمية لا ترتيب تلقائي. راجع **Decisions and limits** بالـREADME الرئيسي.

