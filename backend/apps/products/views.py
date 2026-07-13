from django.db.models import Q
from django_filters import rest_framework as filters
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import BrowsingHistory
from apps.users.permissions import IsAdmin, IsSeller

from .models import Category, Coupon, Product, ProductImage, Wishlist
from .serializers import (
    CategorySerializer,
    CouponSerializer,
    CouponValidateSerializer,
    ProductCreateUpdateSerializer,
    ProductDetailSerializer,
    ProductImageSerializer,
    ProductListSerializer,
    WishlistSerializer,
)


class CategoryListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/products/categories/"""
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    search_fields = ['name']

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdmin()]
        return [permissions.AllowAny()]


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/products/categories/<slug>/"""
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    lookup_field = 'slug'

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdmin()]


class ProductFilter(filters.FilterSet):
    min_price = filters.NumberFilter(field_name='price', lookup_expr='gte')
    max_price = filters.NumberFilter(field_name='price', lookup_expr='lte')
    category = filters.CharFilter(field_name='category__slug')
    min_rating = filters.NumberFilter(field_name='rating', lookup_expr='gte')
    in_stock = filters.BooleanFilter(method='filter_in_stock')

    class Meta:
        model = Product
        fields = ['category', 'seller', 'is_active']

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(stock__gt=0)
        return queryset


class ProductListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/products/"""
    filterset_class = ProductFilter
    search_fields = ['name', 'description', 'tags', 'sku']
    ordering_fields = ['price', 'rating', 'created_at', 'name']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = Product.objects.select_related('category', 'seller').prefetch_related('images')
        if self.request.user.is_authenticated and (
            self.request.user.is_seller or self.request.user.is_admin_user
        ):
            if self.request.method != 'GET' or self.request.query_params.get('mine'):
                if not self.request.user.is_admin_user:
                    return qs.filter(seller=self.request.user)
        return qs.filter(is_active=True)

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ProductCreateUpdateSerializer
        return ProductListSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsSeller()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)


class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/products/<slug>/"""
    lookup_field = 'slug'

    def get_queryset(self):
        qs = Product.objects.select_related('category', 'seller').prefetch_related('images')
        if self.request.method == 'GET':
            return qs
        user = self.request.user
        if user.is_authenticated and user.is_admin_user:
            return qs
        if user.is_authenticated and user.is_seller:
            return qs.filter(seller=user)
        return qs.none()

    def get_serializer_class(self):
        if self.request.method in ('PATCH', 'PUT'):
            return ProductCreateUpdateSerializer
        return ProductDetailSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsSeller()]

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.is_authenticated:
            BrowsingHistory.objects.create(user=request.user, product=instance)
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class ProductImageUploadView(generics.CreateAPIView):
    """POST /api/products/<slug>/images/"""
    serializer_class = ProductImageSerializer
    permission_classes = [IsSeller]
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        user = self.request.user
        qs = Product.objects.all()
        if not user.is_admin_user:
            qs = qs.filter(seller=user)
        product = qs.get(slug=self.kwargs['slug'])
        instance = serializer.save(product=product)
        if instance.is_primary:
            ProductImage.objects.filter(product=product).exclude(pk=instance.pk).update(is_primary=False)


class WishlistListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/products/wishlist/"""
    serializer_class = WishlistSerializer

    def get_queryset(self):
        return Wishlist.objects.filter(user=self.request.user).select_related('product')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class WishlistRemoveView(generics.DestroyAPIView):
    """DELETE /api/products/wishlist/<product_id>/"""
    lookup_url_kwarg = 'product_id'

    def get_object(self):
        return Wishlist.objects.get(
            user=self.request.user,
            product_id=self.kwargs['product_id'],
        )


class CouponListView(generics.ListAPIView):
    """GET /api/products/coupons/ - Admin only"""
    queryset = Coupon.objects.filter(is_active=True)
    serializer_class = CouponSerializer
    permission_classes = [IsAdmin]


class CouponValidateView(APIView):
    """POST /api/products/coupons/validate/"""
    def post(self, request):
        serializer = CouponValidateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            coupon = Coupon.objects.get(code=serializer.validated_data['code'].upper())
            discount = coupon.calculate_discount(serializer.validated_data['subtotal'])
            return Response({
                'valid': coupon.is_valid() and discount > 0,
                'discount': discount,
                'coupon': CouponSerializer(coupon).data,
            })
        except Coupon.DoesNotExist:
            return Response({'valid': False, 'discount': 0, 'error': 'Invalid coupon code.'})
