from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta

from apps.products.models import Category, Coupon, Product
from apps.users.models import User


class Command(BaseCommand):
    help = 'Seed database with sample data'

    def handle(self, *args, **options):
        admin, _ = User.objects.get_or_create(
            email='admin@ecommerce.com',
            defaults={
                'username': 'admin',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_email_verified': True,
            },
        )
        admin.set_password('admin123')
        admin.save()

        seller, _ = User.objects.get_or_create(
            email='seller@ecommerce.com',
            defaults={
                'username': 'seller',
                'role': User.Role.SELLER,
                'seller_approved': True,
                'is_email_verified': True,
            },
        )
        seller.set_password('seller123')
        seller.save()

        customer, _ = User.objects.get_or_create(
            email='customer@ecommerce.com',
            defaults={
                'username': 'customer',
                'role': User.Role.CUSTOMER,
                'is_email_verified': True,
            },
        )
        customer.set_password('customer123')
        customer.save()

        categories_data = [
            ('Electronics', 'Latest gadgets and devices'),
            ('Fashion', 'Clothing and accessories'),
            ('Home & Kitchen', 'Home essentials'),
            ('Books', 'Books and stationery'),
            ('Sports', 'Sports and fitness gear'),
        ]

        categories = {}
        for name, desc in categories_data:
            cat, _ = Category.objects.get_or_create(name=name, defaults={'description': desc})
            categories[name] = cat

        products_data = [
            ('Gaming Laptop Pro', 'High performance gaming laptop with RTX graphics', 89999, 74999, 25, 'LAP-001', 'Electronics', 'gaming,laptop,rtx'),
            ('Wireless Earbuds', 'Premium noise cancelling earbuds', 4999, 3999, 100, 'AUD-001', 'Electronics', 'audio,wireless'),
            ('Smartphone X', 'Latest flagship smartphone', 59999, 54999, 50, 'PHN-001', 'Electronics', 'phone,smartphone'),
            ('Running Shoes', 'Lightweight running shoes', 3999, 2999, 80, 'SHO-001', 'Sports', 'shoes,running'),
            ('Coffee Maker', 'Automatic drip coffee maker', 5999, None, 30, 'KIT-001', 'Home & Kitchen', 'kitchen,coffee'),
            ('Python Programming Book', 'Learn Python from scratch', 899, 699, 200, 'BOK-001', 'Books', 'book,python,programming'),
            ('Men Casual Shirt', 'Cotton casual shirt', 1499, 999, 150, 'FAS-001', 'Fashion', 'shirt,casual,men'),
            ('Yoga Mat', 'Non-slip yoga mat', 999, 799, 60, 'SPT-001', 'Sports', 'yoga,fitness'),
        ]

        for name, desc, price, disc, stock, sku, cat, tags in products_data:
            Product.objects.get_or_create(
                sku=sku,
                defaults={
                    'name': name,
                    'description': desc,
                    'price': price,
                    'discounted_price': disc,
                    'stock': stock,
                    'category': categories[cat],
                    'seller': seller,
                    'tags': tags,
                    'specifications': {'brand': 'StoreBrand', 'warranty': '1 year'},
                },
            )

        Coupon.objects.get_or_create(
            code='WELCOME10',
            defaults={
                'description': '10% off on first order',
                'discount_type': 'percentage',
                'discount_value': 10,
                'min_order_amount': 500,
                'max_discount': 1000,
                'valid_from': timezone.now() - timedelta(days=1),
                'valid_until': timezone.now() + timedelta(days=365),
            },
        )

        self.stdout.write(self.style.SUCCESS('Database seeded successfully!'))
        self.stdout.write('Admin: admin@ecommerce.com / admin123')
        self.stdout.write('Seller: seller@ecommerce.com / seller123')
        self.stdout.write('Customer: customer@ecommerce.com / customer123')
