from datetime import date
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.order import OrderSource, OrderStatus, OrderType, PaymentStatus
from app.models.user import User
from app.schemas.order import (
    CheckoutRequest, GuestCheckoutRequest, OrderAdminDetailOut, OrderAdminOut, OrderAdminPage, OrderDetailOut, OrderOut, OrderPage,
    PaymentUpdate, StatusChange,
)
from app.services import order_admin_service, order_service

router = APIRouter()
staff = require_roles("manager", "admin", "owner")


RECEIPTS_DIR = Path(__file__).resolve().parents[4] / "uploads" / "receipts"
RECEIPTS_DIR.mkdir(parents=True, exist_ok=True)


def _find_receipt_file(order_id: int) -> Path | None:
    for ext in (".jpg", ".jpeg", ".png", ".pdf"):
        p = RECEIPTS_DIR / f"order_{order_id}{ext}"
        if p.exists():
            return p
    return None


def _admin_out(order, customer) -> OrderAdminOut:
    return OrderAdminOut(**OrderOut.model_validate(order).model_dump(),
                         customer_name=customer.name if customer else None,
                         customer_phone=customer.phone if customer else None,
                         customer_email=customer.email if customer else None,
                         has_receipt=_find_receipt_file(order.id) is not None)


def _admin_detail(db: Session, order_id: int) -> OrderAdminDetailOut:
    order, customer, address = order_admin_service.get_order_detail(db, order_id)
    base = OrderDetailOut.model_validate(order).model_dump()
    return OrderAdminDetailOut(**base,
                               customer_name=customer.name if customer else None,
                               customer_phone=customer.phone if customer else None,
                               customer_email=customer.email if customer else None,
                               address=address)


# ------------------------------------------------------------------ customer
@router.post("", response_model=OrderDetailOut, status_code=status.HTTP_201_CREATED)
def checkout(payload: CheckoutRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Turns the current cart into an order (prices, coupon, tax, delivery fee and stock are decided here)."""
    return order_service.checkout(db, user, payload)


@router.post("/guest", response_model=OrderDetailOut, status_code=status.HTTP_201_CREATED)
def guest_checkout(payload: GuestCheckoutRequest, db: Session = Depends(get_db)):
    """Allows guest (unregistered) customers to place an order by providing their name and phone."""
    return order_service.guest_checkout(db, payload)


@router.get("/guest/track", response_model=OrderDetailOut)
def track_guest_order(order_number: str, db: Session = Depends(get_db)):
    """Public endpoint — lets guest customers track their order by order number without signing in."""
    return order_service.get_order_by_number(db, order_number)


@router.get("", response_model=OrderPage)
def list_my_orders(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    items, total = order_service.list_my_orders(db, user, page=page, limit=limit)
    return OrderPage(items=items, total=total, page=page, limit=limit)


# --------------------------------------------------------------------- staff
@router.get("/admin/list", response_model=OrderAdminPage)
def admin_list_orders(
    status: OrderStatus | None = None,
    payment_status: PaymentStatus | None = None,
    order_source: OrderSource | None = None,
    order_type: OrderType | None = None,
    branch_id: int | None = None,
    search: str | None = Query(default=None, max_length=100, description="order number, customer name/phone/email"),
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(staff),
):
    orders, customers, total = order_admin_service.list_orders(
        db, status=status, payment_status=payment_status, source=order_source, order_type=order_type,
        branch_id=branch_id, search=search, date_from=date_from, date_to=date_to, page=page, limit=limit)
    return OrderAdminPage(items=[_admin_out(o, customers.get(o.customer_id)) for o in orders],
                          total=total, page=page, limit=limit)


@router.get("/admin/{order_id}", response_model=OrderAdminDetailOut)
def admin_get_order(order_id: int, db: Session = Depends(get_db), user: User = Depends(staff)):
    return _admin_detail(db, order_id)


@router.patch("/{order_id}/status", response_model=OrderAdminDetailOut)
def change_status(order_id: int, payload: StatusChange, db: Session = Depends(get_db),
                  user: User = Depends(staff)):
    order, customer, address = order_admin_service.change_status(db, user=user, order_id=order_id, new_status=payload.status,
                                                                 note=payload.note)
    base = OrderDetailOut.model_validate(order).model_dump()
    return OrderAdminDetailOut(**base,
                               customer_name=customer.name if customer else None,
                               customer_phone=customer.phone if customer else None,
                               customer_email=customer.email if customer else None,
                               address=address)


@router.patch("/{order_id}/payment", response_model=OrderAdminDetailOut)
def update_payment(order_id: int, payload: PaymentUpdate, db: Session = Depends(get_db),
                   user: User = Depends(staff)):
    order_admin_service.set_payment_status(db, user=user, order_id=order_id, new_status=payload.status,
                                           transaction_reference=payload.transaction_reference)
    return _admin_detail(db, order_id)


# ------------------------------------------------------- customer (by id)
@router.post("/{order_id}/receipt")
async def upload_payment_receipt(order_id: int, file: UploadFile = File(...)):
    """Upload payment receipt (jpg, png, pdf) for an order."""
    ext = Path(file.filename or "").suffix.lower()
    if ext not in (".jpg", ".jpeg", ".png", ".pdf"):
        raise HTTPException(status_code=400, detail="Only jpg, png, and pdf files are allowed.")
    # Remove any existing receipt for this order
    for old_ext in (".jpg", ".jpeg", ".png", ".pdf"):
        old_p = RECEIPTS_DIR / f"order_{order_id}{old_ext}"
        if old_p.exists():
            old_p.unlink()
    dest = RECEIPTS_DIR / f"order_{order_id}{ext}"
    content = await file.read()
    dest.write_bytes(content)
    return {"message": "Receipt uploaded", "filename": dest.name}


@router.get("/{order_id}/receipt")
def download_payment_receipt(order_id: int):
    """Download payment receipt for an order."""
    p = _find_receipt_file(order_id)
    if not p:
        raise HTTPException(status_code=404, detail="Payment receipt not found.")
    return FileResponse(path=str(p), filename=p.name, media_type="application/octet-stream")


@router.get("/{order_id}", response_model=OrderDetailOut)
def get_order(order_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return order_service.get_order(db, user, order_id)


@router.patch("/{order_id}/cancel", response_model=OrderDetailOut)
def cancel_order(order_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return order_service.cancel_order(db, user, order_id)
