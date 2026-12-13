from django.shortcuts import get_object_or_404, render

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status, generics
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.views import TokenObtainPairView
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter
from django.db.models import Avg, Count, F
from django.http import Http404



from .serializers import *

# Create your views here.

class ProfilView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        serializer = ProfilSerializer(user)
        return Response(serializer.data)

    def patch(self, request):
        user = request.user
        data = request.data
        serializer = ProfilSerializer(
            user,
            data=data,
            partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def post(self, request):
        pass

    def delete(self, request):
        pass

class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer

class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data['refresh']).blacklist()
        except (KeyError, TokenError):
            return Response(
                {'detail': "Yaroqsiz yoki yuborilmagan refresh token"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_205_RESET_CONTENT)

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

class HomeView(generics.ListAPIView):
    queryset = News.objects.filter(status='published')
    serializer_class = NewsSerializer

class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()

        return Response({'detail': "Parol muvofaqqiyatli o'zgartirildi!"})

class PasswordResetRequestView(APIView):

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response("Elektron pochtangizga parolni yangilashingiz uchun havola yubordik.", status=status.HTTP_200_OK)

class PasswordResetConfirmView(APIView):

    def post(self, request, uid, token):
        data = request.data.copy()

        data['uid'] = uid
        data['token'] = token

        serializer = PasswordResetConfirmSerializer(
            data=data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response("Parol muvofaqqiyat yangilandi!", status=status.HTTP_200_OK)
    
class SearchView(generics.ListAPIView):
    queryset = News.objects.filter(status='published')

    serializer_class = NewsSerializer

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
    ]

    filterset_fields = [
        'category',
        'tag',
        'author',
    ]

    search_fields = [
        'title',
        'short_description',
        'body',
        'author__username',
        'author__full_name',
    ]

class NewsViewCountView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, slug):
        updated = News.objects.filter(slug=slug, status='published').update(view_count=F('view_count') + 1)
        if not updated:
            raise Http404('News not found')
        view_count = News.objects.values_list('view_count', flat=True).get(slug=slug)
        return Response({'view_count': view_count})

class CommentVeiw(APIView):

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    def post(self, request, pk):
        user = request.user
        news = get_object_or_404(News, id=pk, status='published')
        serializer = CommentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=user, news=news)
            return Response(serializer.data, status=201)
        return Response(serializer.errors, status=400)

    def get(self, request, pk):
        comments = Comment.objects.filter(news_id=pk, is_approved=True)
        serializer = CommentSerializer(comments, many=True)
        return Response(serializer.data)
    
class SavedArticleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        article = get_object_or_404(News, id=pk, status='published')
        saved, created = SavedArticle.objects.get_or_create(
            user=request.user, 
            article=article
            )
        serializer = SavedArticleSerializer(saved)
        if created:
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def get(self, request):
        saved_article = SavedArticle.objects.filter(user=request.user)
        serializer = SavedArticleSerializer(
            saved_article,
            many=True
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    
    def delete(self, request, pk):
        article = get_object_or_404(
            SavedArticle, 
            user=request.user, 
            id=pk
            )
        article.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

class AdvertisementListView(APIView):
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        advertisements = Advertisement.objects.filter(is_active=True)
        serializer = AdvertisementSerializer(advertisements, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)