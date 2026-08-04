from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.demo_images import make_product_image
from catalog.models import Category, Product
from reviews.models import Review
from vendors.models import VendorProfile

User = get_user_model()

CATEGORIES = ['Lighting', 'Furniture', 'Home Decor', 'Kitchen', 'Textiles']

# Demo shoppers used to seed review content. Reviews are created directly at
# the model level, which deliberately bypasses the purchase gate that guards
# the public API (orders don't exist until Phase 4).
CUSTOMERS = [
    {'email': 'ayesha@demo.com', 'first_name': 'Ayesha', 'last_name': 'Rahman'},
    {'email': 'rifat@demo.com', 'first_name': 'Rifat', 'last_name': 'Hossain'},
    {'email': 'mim@demo.com', 'first_name': 'Mim', 'last_name': 'Akter'},
]

# Seeded reviews keyed by vendor email: (customer_email, product_name|None, rating, comment).
# product_name None => a storefront (vendor) review.
REVIEWS = {
    'lumen@demo.com': [
        ('ayesha@demo.com', None, 5, 'Beautiful lighting and quick delivery. Would buy again.'),
        ('rifat@demo.com', None, 4, 'Good quality, packaging could be sturdier.'),
        ('ayesha@demo.com', 'Arc floor lamp', 5, 'The marble base feels premium. Lights up the whole room.'),
        ('mim@demo.com', 'Brass desk lamp', 4, 'Sleek and adjustable, a touch heavy though.'),
    ],
    'oakline@demo.com': [
        ('mim@demo.com', None, 5, 'Solid craftsmanship, exactly as pictured.'),
        ('rifat@demo.com', 'Rattan lounge chair', 4, 'Very comfy, assembly took a while.'),
        ('ayesha@demo.com', 'Linen throw blanket', 5, 'Soft and cosy, washes well.'),
    ],
    'terra@demo.com': [
        ('ayesha@demo.com', None, 5, 'Lovely kitchenware, arrived well packed.'),
        ('mim@demo.com', 'Stoneware dinner set', 5, 'Gorgeous glaze, dishwasher safe as promised.'),
        ('rifat@demo.com', 'Cast iron skillet', 4, 'Heavy and heats evenly. Needed seasoning.'),
    ],
}

VENDORS = [
    {
        'email': 'lumen@demo.com',
        'business_name': 'Lumen BD',
        'first_name': 'Nadia',
        'return_policy': '7-day return on unused items in original packaging.',
        'shipping_rate': Decimal('60'),
        'products': [
            ('Arc floor lamp', 'Lighting', '4200', 8, 'Warm ambient arc lamp with marble base.'),
            ('Brass desk lamp', 'Lighting', '2600', 15, 'Adjustable brass task lamp.'),
            ('Paper pendant light', 'Lighting', '1800', 20, 'Handmade rice-paper pendant shade.'),
            ('Wall sconce, matte', 'Lighting', '1500', 12, 'Minimal up-down wall sconce.'),
            ('Ceramic table lamp', 'Lighting', '3100', 10, 'Hand-thrown ceramic base with linen shade.'),
            ('Woven pendant, jute', 'Lighting', '2400', 14, 'Natural jute basket pendant shade.'),
        ],
    },
    {
        'email': 'oakline@demo.com',
        'business_name': 'Oakline Studio',
        'first_name': 'Tanvir',
        'return_policy': 'Exchange within 14 days for manufacturing defects.',
        'shipping_rate': Decimal('120'),
        'products': [
            ('Oak side table', 'Furniture', '5600', 6, 'Solid oak side table, oil finish.'),
            ('Rattan lounge chair', 'Furniture', '9800', 3, 'Woven rattan chair with cushion.'),
            ('Linen throw blanket', 'Textiles', '2200', 25, 'Stonewashed pure linen throw.'),
            ('Ceramic vase set', 'Home Decor', '1900', 18, 'Set of three matte ceramic vases.'),
            ('Walnut bookshelf', 'Furniture', '12500', 4, 'Five-tier solid walnut bookshelf.'),
            ('Wool area rug', 'Textiles', '7400', 7, 'Hand-tufted wool rug, 5x8 ft.'),
        ],
    },
    {
        'email': 'terra@demo.com',
        'business_name': 'Terra & Co',
        'first_name': 'Sadia',
        'return_policy': '10-day return on unused kitchenware.',
        'shipping_rate': Decimal('90'),
        'products': [
            ('Stoneware dinner set', 'Kitchen', '4800', 9, '16-piece reactive-glaze stoneware set.'),
            ('Cast iron skillet', 'Kitchen', '2900', 16, 'Pre-seasoned 10-inch cast iron skillet.'),
            ('Acacia serving board', 'Kitchen', '1600', 22, 'Live-edge acacia cheese/serving board.'),
            ('Woven table runner', 'Textiles', '1300', 19, 'Handloom cotton table runner.'),
            ('Terracotta planter', 'Home Decor', '1100', 30, 'Matte terracotta planter with saucer.'),
        ],
    },
]


class Command(BaseCommand):
    help = 'Seed demo categories, approved vendors, products, images and reviews.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset-images', action='store_true',
            help='Regenerate images even for products that already have one.',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        reset_images = options['reset_images']
        cats = {name: Category.objects.get_or_create(name=name)[0] for name in CATEGORIES}
        self.stdout.write(f'Categories: {len(cats)}')

        img_index = 0
        for v in VENDORS:
            user, _ = User.objects.get_or_create(
                email=v['email'],
                defaults={'role': User.Role.VENDOR, 'first_name': v['first_name']},
            )
            user.role = User.Role.VENDOR
            user.set_password('demo12345')
            user.save()

            profile, _ = VendorProfile.objects.get_or_create(
                user=user, defaults={'business_name': v['business_name']}
            )
            profile.business_name = v['business_name']
            profile.verification_status = VendorProfile.Verification.APPROVED
            profile.return_policy = v['return_policy']
            profile.shipping_rate = v['shipping_rate']
            profile.save()

            for name, cat, price, stock, desc in v['products']:
                product, _ = Product.objects.get_or_create(
                    vendor=profile,
                    name=name,
                    defaults={
                        'category': cats[cat],
                        'price': Decimal(price),
                        'stock': stock,
                        'description': desc,
                    },
                )
                if reset_images or not product.image:
                    product.image.delete(save=False)  # drop any stale file
                    product.image.save(
                        f'{product.slug}.png',
                        make_product_image(name, v['business_name'], img_index),
                        save=True,
                    )
                img_index += 1
            self.stdout.write(self.style.SUCCESS(
                f'Vendor {v["business_name"]}: {len(v["products"])} products'
            ))

        # Demo shoppers.
        customers = {}
        for c in CUSTOMERS:
            user, _ = User.objects.get_or_create(
                email=c['email'],
                defaults={'role': User.Role.CUSTOMER, 'first_name': c['first_name'],
                          'last_name': c['last_name']},
            )
            user.set_password('demo12345')
            user.save()
            customers[c['email']] = user
        self.stdout.write(f'Customers: {len(customers)}')

        # Reviews — created at model level so storefronts have content to show.
        review_count = 0
        for vendor_email, entries in REVIEWS.items():
            profile = VendorProfile.objects.get(user__email=vendor_email)
            for cust_email, product_name, rating, comment in entries:
                customer = customers[cust_email]
                if product_name is None:
                    Review.objects.get_or_create(
                        customer=customer, vendor=profile,
                        defaults={'rating': rating, 'comment': comment},
                    )
                else:
                    product = Product.objects.get(vendor=profile, name=product_name)
                    Review.objects.get_or_create(
                        customer=customer, product=product,
                        defaults={'rating': rating, 'comment': comment},
                    )
                review_count += 1
        self.stdout.write(self.style.SUCCESS(f'Reviews: {review_count}'))

        self.stdout.write(self.style.SUCCESS(
            'Demo data ready. All demo logins use password: demo12345'
        ))
