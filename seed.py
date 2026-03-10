from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app.models import Base, User
from app.auth import get_password_hash

# Ensure tables exist
Base.metadata.create_all(bind=engine)

def seed_db():
    db: Session = SessionLocal()
    
    # 建立經理帳號
    manager_email = "manager@projectmate.com"
    if not db.query(User).filter(User.email == manager_email).first():
        manager = User(
            email=manager_email,
            name="主管阿明",
            hashed_password=get_password_hash("123456"),
            role="manager"
        )
        db.add(manager)
        
    # 建立工程師帳號
    engineer_email = "engineer@projectmate.com"
    if not db.query(User).filter(User.email == engineer_email).first():
        engineer = User(
            email=engineer_email,
            name="工程師小黑",
            hashed_password=get_password_hash("123456"),
            role="engineer"
        )
        db.add(engineer)
        
    db.commit()
    print("Database seeding completed.")
    db.close()

if __name__ == "__main__":
    seed_db()
