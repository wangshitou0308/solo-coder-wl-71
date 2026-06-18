# 城市流浪猫群TNR记录与群落管理系统 - 技术架构文档

## 1. 架构设计

```mermaid
graph TD
    subgraph "前端应用层"
        A["React 18 SPA 应用"]
        B["路由管理 (React Router)"]
        C["状态管理 (Zustand)"]
        D["UI 组件库 (TailwindCSS + Headless UI)"]
        E["图表可视化 (Recharts)"]
    end
    subgraph "数据服务层"
        F["LocalStorage 持久化"]
        G["Mock 数据服务"]
        H["工具函数模块"]
    end
    A --> B
    A --> C
    A --> D
    A --> E
    C --> F
    A --> G
    A --> H
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **样式方案**：TailwindCSS@3 + PostCSS
- **路由管理**：React Router DOM@6
- **状态管理**：Zustand（轻量级状态管理，适合中小型应用）
- **图表库**：Recharts（支持柱状图、折线图、饼图等）
- **日期处理**：date-fns
- **图标**：Lucide React
- **数据持久化**：浏览器 LocalStorage
- **数据来源**：内置 Mock 数据，无后端依赖
- **图片方案**：使用 text_to_image API 生成猫咪特征照片

## 3. 路由定义

| 路由路径 | 页面组件 | 页面用途 |
|----------|----------|----------|
| `/` | Dashboard | 数据仪表盘，核心指标与待办提醒 |
| `/colonies` | ColonyList | 群落列表，搜索筛选与快速操作 |
| `/colonies/new` | ColonyForm | 新建群落档案 |
| `/colonies/:id` | ColonyDetail | 群落详情，猫只列表与统计 |
| `/colonies/:id/edit` | ColonyForm | 编辑群落档案 |
| `/cats` | CatList | 猫只列表，多维度筛选 |
| `/cats/new` | CatForm | 新建猫只档案 |
| `/cats/:id` | CatDetail | 猫只详情，TNR时间线与健康记录 |
| `/cats/:id/edit` | CatForm | 编辑猫只档案 |
| `/tnr` | TnrList | TNR操作记录列表 |
| `/tnr/new` | TnrForm | 新建TNR操作记录 |
| `/tnr/:id` | TnrDetail | TNR操作详情 |
| `/health` | HealthList | 健康监测记录列表 |
| `/health/new` | HealthForm | 新建健康记录 |
| `/resources/hospitals` | HospitalList | 合作医院管理 |
| `/resources/supplies` | SupplyList | 物资库存与借还管理 |
| `/statistics` | Statistics | 统计分析报表 |

## 4. 数据模型

### 4.1 实体关系图 (ERD)

```mermaid
erDiagram
    COLONY ||--o{ CAT : contains
    COLONY ||--o{ OBSERVATION_PLAN : has
    COLONY ||--o{ OBSERVATION_RECORD : produces
    USER ||--o{ COLONY : manages
    CAT ||--o{ TNR_RECORD : has
    CAT ||--o{ HEALTH_RECORD : has
    HOSPITAL ||--o{ TNR_RECORD : performs
    SUPPLY_ITEM ||--o{ SUPPLY_LOAN : referenced_by
    USER ||--o{ SUPPLY_LOAN : borrows
    USER ||--o{ TNR_RECORD : conducts

    COLONY {
        string id PK
        string name
        string location
        string address
        number lat
        number lng
        string manager_id FK
        string observation_cycle
        string description
        string cover_image
        boolean is_focus
        date created_at
    }

    CAT {
        string id PK
        string colony_id FK
        string name
        string color_pattern
        string gender
        number estimated_age_months
        string age_category
        boolean is_neutered
        boolean is_ear_tipped
        boolean is_kitten
        number expected_neuter_age_weeks
        string identifying_features
        string photo_url
        string status
        date first_seen
    }

    TNR_RECORD {
        string id PK
        string cat_id FK
        string colony_id FK
        string trapper_id FK
        string trap_cage_number
        string bait_type
        date trap_date
        string hospital_id FK
        string doctor_name
        string surgery_method
        date surgery_date
        boolean has_ear_tip
        string ear_tip_side
        string vaccines
        string deworming
        string recovery_notes
        number recovery_days
        date release_date
        string releaser_id FK
        string release_notes
        string status
    }

    HEALTH_RECORD {
        string id PK
        string cat_id FK
        string observer_id FK
        date record_date
        number body_condition_score
        boolean has_stomatitis
        boolean has_injury
        string injury_location
        boolean has_parasites
        boolean has_respiratory
        boolean has_diarrhea
        string other_symptoms
        string severity
        boolean is_resolved
        string treatment_plan
        string notes
    }

    OBSERVATION_PLAN {
        string id PK
        string colony_id FK
        string plan_name
        number cycle_days
        date next_due_date
        string observer_id FK
        string tasks
        boolean is_active
    }

    OBSERVATION_RECORD {
        string id PK
        string colony_id FK
        string observer_id FK
        date observation_date
        number cat_count_seen
        string weather
        string notes
        string[] photos
    }

    HOSPITAL {
        string id PK
        string name
        string contact_person
        string phone
        string address
        string cooperation_scope
        string discount_rate
        string notes
        boolean is_active
    }

    SUPPLY_ITEM {
        string id PK
        string name
        string category
        string model
        number total_quantity
        number available_quantity
        string location
        string notes
    }

    SUPPLY_LOAN {
        string id PK
        string supply_item_id FK
        string borrower_id FK
        number quantity
        date loan_date
        date expected_return_date
        date actual_return_date
        string purpose
        string status
    }

    USER {
        string id PK
        string name
        string role
        string phone
        string email
        string avatar
        boolean is_active
    }
```

### 4.2 数据常量定义

```typescript
// 花色类型
const COLOR_PATTERNS = [
  '橘猫', '三花', '狸花', '奶牛', '纯黑', '纯白',
  '玳瑁', '蓝猫', '银渐层', '其他'
] as const;

// 性别
const GENDERS = ['公', '母', '未知'] as const;

// 年龄段
const AGE_CATEGORIES = ['幼猫(<6月)', '亚成体(6-12月)', '成体(1-7岁)', '老年(>7岁)'] as const;

// TNR状态
const TNR_STATUSES = ['待诱捕', '已诱捕', '手术中', '恢复中', '已放归', '取消'] as const;

// 体况评分等级 (1-9分)
const BCS_LEVELS = [
  { score: 1, label: '极瘦', color: '#EF4444' },
  { score: 2, label: '过瘦', color: '#F97316' },
  { score: 3, label: '偏瘦', color: '#EAB308' },
  { score: 4, label: '略瘦', color: '#84CC16' },
  { score: 5, label: '理想', color: '#22C55E' },
  { score: 6, label: '略胖', color: '#84CC16' },
  { score: 7, label: '偏胖', color: '#EAB308' },
  { score: 8, label: '过胖', color: '#F97316' },
  { score: 9, label: '肥胖', color: '#EF4444' },
] as const;

// 症状严重程度
const SEVERITY_LEVELS = ['轻微', '中等', '严重', '危急'] as const;

// 物资类别
const SUPPLY_CATEGORIES = ['诱捕笼', '医疗物资', '猫粮', '其他'] as const;

// 借还状态
const LOAN_STATUSES = ['借出中', '已归还', '逾期'] as const;
```

## 5. 核心功能模块

### 5.1 自动统计计算

- **群落绝育率** = (已绝育猫只数 / 群落猫只总数) × 100%
- **TNR月度操作量**：按月份统计TNR记录数量
- **幼猫新增统计**：按时间范围统计新建幼猫档案数
- **绝育覆盖率** = (所有已绝育猫只 / 所有猫只总数) × 100%
- **重点群落判定规则**：绝育率 < 50% 或 异常健康记录 > 3条 或 幼猫数 > 5只

### 5.2 异常提醒规则

- **健康异常**：BCS ≤ 2 或 BCS ≥ 8 或 存在「危急」症状
- **幼猫绝育提醒**：幼猫周龄 ≥ 12周 且 未绝育
- **物资逾期**：实际归还日期为空 且 当前日期 > 预计归还日期
- **观察计划到期**：当前日期 ≥ next_due_date

### 5.3 状态流转

TNR记录状态机：
```
待诱捕 → 已诱捕 → 手术中 → 恢复中 → 已放归
                    ↓
                   取消（任意状态可进入）
```
