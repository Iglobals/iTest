"""Centralized IES brand logo and Keypoints eBook cover catalog.

Matches books by:
  1. IES `book_id` (int or str, e.g. '1'..'19', '25'..'27')
  2. Sorted `exam_keys` tuple for 3-in-1 Master Keypoints combos
  3. Single `exam_key` (catalog_key, e.g. 'jupeb-chemistry')
  4. Subject name / alias (case-insensitive fallback)
"""
from __future__ import annotations

from markupsafe import Markup, escape

IES_LOGO_LOCAL_URL = '/static/brand/ies-logo.png'
IES_LOGO_PUBLIC_URL = 'https://www.iglobalseducationalservices.org/static/logo.png'

# Single-Subject JUPEB Keypoints (10 books)
IES_SINGLE_SUBJECT_BOOKS: dict[str, dict] = {
    'jupeb-mathematics': {
        'book_id': '1',
        'title': 'JUPEB KEYPOINTS FOR MATHEMATICS',
        'cover_url': 'https://i.ibb.co/RGWHftZk/IGLOBALS-MATHS-044519-jpg.jpg',
    },
    'jupeb-physics': {
        'book_id': '2',
        'title': 'JUPEB KEYPOINTS FOR PHYSICS',
        'cover_url': 'https://i.ibb.co/KcDk1GzP/iglobals-physics-044503-jpg.jpg',
    },
    'jupeb-biology': {
        'book_id': '3',
        'title': 'JUPEB KEYPOINTS FOR BIOLOGY',
        'cover_url': 'https://i.ibb.co/3yZnJYGm/iglobals-biology-044443-jpg.jpg',
    },
    'jupeb-chemistry': {
        'book_id': '4',
        'title': 'JUPEB KEYPOINTS FOR CHEMISTRY',
        'cover_url': 'https://i.ibb.co/Jjvwg5V0/iglobals-chemistry-044512-jpg.jpg',
    },
    'jupeb-accounting': {
        'book_id': '5',
        'title': 'JUPEB KEYPOINTS FOR ACCOUNTING',
        'cover_url': 'https://i.ibb.co/fdsX2sPH/iglobals-accounting-121210-jpg.jpg',
    },
    'jupeb-business-studies': {
        'book_id': '6',
        'title': 'JUPEB KEYPOINTS FOR BUSINESS STUDIES',
        'cover_url': 'https://i.ibb.co/fVNFxGM3/iglobals-business-121230-jpg.jpg',
    },
    'jupeb-government': {
        'book_id': '7',
        'title': 'JUPEB KEYPOINTS FOR GOVERNMENT',
        'cover_url': 'https://i.ibb.co/YF7Z23vy/IGLOBALS-GOVERNMENT-120727-jpg.jpg',
    },
    'jupeb-literature-in-english': {
        'book_id': '8',
        'title': 'JUPEB KEYPOINTS FOR LITERATURE-IN-ENGLISH',
        'cover_url': 'https://i.ibb.co/Q3cSHg1C/iglobals-lit-in-eng-120719-jpg.jpg',
    },
    'jupeb-economics': {
        'book_id': '9',
        'title': 'JUPEB KEYPOINTS FOR ECONOMICS',
        'cover_url': 'https://i.ibb.co/YFJzjp9N/IGLOBALS-ECONOMICS-120709-jpg.jpg',
    },
    'jupeb-crs': {
        'book_id': '10',
        'title': 'JUPEB KEYPOINTS FOR CHRISTIAN RELIGIOUS STUDIES',
        'cover_url': 'https://i.ibb.co/N2DK8cZb/iglobals-crs-120738-jpg.jpg',
    },
}

# Three-in-One Master Keypoints Combos (8 books), keyed by sorted tuple of exam_keys
IES_COMBO_BOOKS: dict[tuple[str, ...], dict] = {
    tuple(sorted(('jupeb-mathematics', 'jupeb-physics', 'jupeb-chemistry'))): {
        'book_id': '11',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR SCIENCE (Maths, Physics, Chemistry)',
        'cover_url': 'https://i.ibb.co/1YgGC5Hh/science-chem-phy-math.jpg',
    },
    tuple(sorted(('jupeb-physics', 'jupeb-chemistry', 'jupeb-biology'))): {
        'book_id': '12',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR SCIENCE (Physics, Chemistry, Biology)',
        'cover_url': 'https://i.ibb.co/3mQBLG2P/science-chem-phy-bio.jpg',
    },
    tuple(sorted(('jupeb-government', 'jupeb-crs', 'jupeb-literature-in-english'))): {
        'book_id': '13',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR ARTS (Government, CRS, Literature)',
        'cover_url': 'https://i.ibb.co/DfC75JG9/art-gov-lit-crs.jpg',
    },
    tuple(sorted(('jupeb-literature-in-english', 'jupeb-crs', 'jupeb-economics'))): {
        'book_id': '14',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR ARTS (Literature, CRS, Economics)',
        'cover_url': 'https://i.ibb.co/0RZHQPn1/art-lit-econs-crs.jpg',
    },
    tuple(sorted(('jupeb-government', 'jupeb-economics', 'jupeb-business-studies'))): {
        'book_id': '15',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR COMMERCIAL (Government, Economics, Business)',
        'cover_url': 'https://i.ibb.co/cK5ktrJX/commercial-gov-bus-eco.jpg',
    },
    tuple(sorted(('jupeb-accounting', 'jupeb-economics', 'jupeb-business-studies'))): {
        'book_id': '16',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR COMMERCIAL (Accounting, Economics, Business)',
        'cover_url': 'https://i.ibb.co/YFxyZbdc/commercial-acc-bus-eco.jpg',
    },
    tuple(sorted(('jupeb-government', 'jupeb-economics', 'jupeb-crs'))): {
        'book_id': '18',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR ARTS (Government, Economics, CRS)',
        'cover_url': 'https://i.ibb.co/9m90gm00/art-gov-econs-crs.jpg',
    },
    tuple(sorted(('jupeb-accounting', 'jupeb-government', 'jupeb-economics'))): {
        'book_id': '19',
        'title': 'THREE-IN-ONE JUPEB MASTER KEYPOINT FOR COMMERCIAL (Accounting, Government, Economics)',
        'cover_url': 'https://i.ibb.co/JwKSgyWv/commercial-acc-gov-eco.jpg',
    },
}

# Free IES Guides / Study Prompt Kits (4 books)
IES_FREE_GUIDES: dict[str, dict] = {
    '17': {
        'book_id': '17',
        'title': 'JUPEB MASTERY GUIDE - FREE EDITION',
        'cover_url': 'https://i.ibb.co/wFSf7psc/image.png',
    },
    '25': {
        'book_id': '25',
        'title': 'JUPEB 16 POINT AI STUDY PROMPT KIT (Science)',
        'cover_url': 'https://res.cloudinary.com/df3kfxr77/image/upload/v1796790124/iglobals/books/blannc91xyia6rvuzkoy.jpg',
    },
    '26': {
        'book_id': '26',
        'title': 'JUPEB 16 POINT AI STUDY PROMPT KIT (Arts & Humanities)',
        'cover_url': 'https://res.cloudinary.com/df3kfxr77/image/upload/v1796790265/iglobals/books/bbln3zhktxeohz5rg1m8.png',
    },
    '27': {
        'book_id': '27',
        'title': 'JUPEB 16 POINT AI STUDY PROMPT KIT (Commercial)',
        'cover_url': 'https://res.cloudinary.com/df3kfxr77/image/upload/v1796790405/iglobals/books/q6b3oyduqqutkahtok4w.jpg',
    },
}

# Unified lookup by IES book_id (string)
IES_BOOKS_BY_ID: dict[str, dict] = {}
for _entry in (*IES_SINGLE_SUBJECT_BOOKS.values(), *IES_COMBO_BOOKS.values(), *IES_FREE_GUIDES.values()):
    IES_BOOKS_BY_ID[str(_entry['book_id'])] = _entry

# Subject name / alias -> exam_key mapping
_SUBJECT_NAME_TO_EXAM_KEY: dict[str, str] = {
    'mathematics': 'jupeb-mathematics',
    'maths': 'jupeb-mathematics',
    'math': 'jupeb-mathematics',
    'physics': 'jupeb-physics',
    'biology': 'jupeb-biology',
    'chemistry': 'jupeb-chemistry',
    'accounting': 'jupeb-accounting',
    'financial accounting': 'jupeb-accounting',
    'business studies': 'jupeb-business-studies',
    'business': 'jupeb-business-studies',
    'government': 'jupeb-government',
    'literature in english': 'jupeb-literature-in-english',
    'literature-in-english': 'jupeb-literature-in-english',
    'literature': 'jupeb-literature-in-english',
    'economics': 'jupeb-economics',
    'christian religious studies': 'jupeb-crs',
    'crs': 'jupeb-crs',
    'c.r.s': 'jupeb-crs',
    'christian religious knowledge': 'jupeb-crs',
}


def _normalize_exam_key(raw: str | None) -> str:
    return (raw or '').strip().lower().replace('_', '-')


def get_ies_logo_url() -> str:
    """Return the self-hosted IES logo path."""
    return IES_LOGO_LOCAL_URL


def ies_logo_img(size: int = 36, alt: str = 'IGLOBALS Educational Services (IES)', extra_style: str = '') -> Markup:
    """Render a crisp, circular/framed real IES logo image with public-URL fallback."""
    safe_alt = escape(alt)
    style = (
        f'width:{int(size)}px;height:{int(size)}px;object-fit:contain;'
        f'border-radius:50%;background:#fff;padding:3px;flex:none;display:block;'
        f'box-shadow:inset 0 0 0 1px rgba(20,21,18,.1);{extra_style}'
    )
    return Markup(
        f'<img src="{IES_LOGO_LOCAL_URL}" '
        f'onerror="this.onerror=null;this.src=\'{IES_LOGO_PUBLIC_URL}\'" '
        f'alt="{safe_alt}" width="{int(size)}" height="{int(size)}" '
        f'loading="lazy" decoding="async" style="{style}">'
    )


def get_ies_book_cover(
    exam_key: str | None = None,
    exam_keys: list[str] | tuple[str, ...] | None = None,
    book_id: str | int | None = None,
    subject_name: str | None = None,
) -> dict | None:
    """Resolve the real IES Keypoints book cover dict (`book_id`, `title`, `cover_url`)."""
    # 1. Exact book_id match
    if book_id is not None and str(book_id).strip():
        hit = IES_BOOKS_BY_ID.get(str(book_id).strip())
        if hit:
            return hit

    # 2. 3-in-1 combo match by sorted exam_keys
    if exam_keys:
        norm_keys = tuple(sorted({_normalize_exam_key(k) for k in exam_keys if k}))
        if len(norm_keys) >= 2:
            hit = IES_COMBO_BOOKS.get(norm_keys)
            if hit:
                return hit
        if len(norm_keys) == 1:
            hit = IES_SINGLE_SUBJECT_BOOKS.get(norm_keys[0])
            if hit:
                return hit

    # 3. Single exam_key match
    if exam_key:
        nk = _normalize_exam_key(exam_key)
        hit = IES_SINGLE_SUBJECT_BOOKS.get(nk)
        if hit:
            return hit

    # 4. Subject name / alias match
    if subject_name:
        sn = ' '.join(subject_name.strip().lower().replace('-', ' ').split())
        mapped = _SUBJECT_NAME_TO_EXAM_KEY.get(sn)
        if not mapped:
            for alias, key in _SUBJECT_NAME_TO_EXAM_KEY.items():
                if alias in sn:
                    mapped = key
                    break
        if mapped and mapped in IES_SINGLE_SUBJECT_BOOKS:
            return IES_SINGLE_SUBJECT_BOOKS[mapped]

    return None
