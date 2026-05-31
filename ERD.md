# Entity Relationship Diagram — Stock Management System (SMS)

## Entities & Attributes

### Product
| Attribute | Type | Key |
|-----------|------|-----|
| productCode | VARCHAR(50) | **PK** |
| productName | VARCHAR(255) | |
| category | VARCHAR(100) | |
| quantityInStock | INT | |
| unitPrice | DECIMAL(12,2) | |
| supplierName | VARCHAR(255) | |
| dateReceived | DATE | |

### Warehouse
| Attribute | Type | Key |
|-----------|------|-----|
| warehouseCode | VARCHAR(50) | **PK** |
| warehouseName | VARCHAR(255) | |
| warehouseLocation | VARCHAR(255) | |

### StockTransaction
| Attribute | Type | Key |
|-----------|------|-----|
| id | BIGINT | **PK** |
| productCode | VARCHAR(50) | **FK → Product** |
| warehouseCode | VARCHAR(50) | **FK → Warehouse** |
| transactionDate | DATETIME | |
| quantityMoved | INT | |
| transactionType | ENUM('IN','OUT') | |

### User (authentication)
| Attribute | Type | Key |
|-----------|------|-----|
| id | INT | **PK** |
| username | VARCHAR(50) | UNIQUE |
| password | VARCHAR(255) | |

## Relationships

```
┌─────────────────┐         ┌──────────────────────┐         ┌─────────────────┐
│    Product      │         │  StockTransaction    │         │   Warehouse     │
├─────────────────┤         ├──────────────────────┤         ├─────────────────┤
│ PK productCode  │◄───N:1──│ FK productCode       │         │ PK warehouseCode│
│    productName  │         │ FK warehouseCode     │──1:N───►│ warehouseName   │
│    category     │         │    transactionDate   │         │ warehouseLocation│
│ quantityInStock │         │    quantityMoved     │         └─────────────────┘
│    unitPrice    │         │    transactionType   │
│  supplierName   │         └──────────────────────┘
│  dateReceived   │
└─────────────────┘
```

## Cardinalities

| Relationship | Cardinality | Description |
|--------------|-------------|-------------|
| Product → StockTransaction | **1 : N** | One product can have many stock transactions |
| Warehouse → StockTransaction | **1 : N** | One warehouse can have many stock transactions |

## Mermaid ERD (for draw.io / Lucidchart reference)

```mermaid
erDiagram
    PRODUCT ||--o{ STOCK_TRANSACTION : "has"
    WAREHOUSE ||--o{ STOCK_TRANSACTION : "records"

    PRODUCT {
        varchar productCode PK
        varchar productName
        varchar category
        int quantityInStock
        decimal unitPrice
        varchar supplierName
        date dateReceived
    }

    WAREHOUSE {
        varchar warehouseCode PK
        varchar warehouseName
        varchar warehouseLocation
    }

    STOCK_TRANSACTION {
        bigint id PK
        varchar productCode FK
        varchar warehouseCode FK
        datetime transactionDate
        int quantityMoved
        enum transactionType
    }

    USER {
        int id PK
        varchar username
        varchar password
    }
```

## Database

- Database name: **SMS**
- Created automatically via `POST /api/setup-db`
