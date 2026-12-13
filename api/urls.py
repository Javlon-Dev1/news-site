from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import *

urlpatterns = [
    path('auth/login/', LoginView.as_view()),
    path('auth/refresh/', TokenRefreshView.as_view()),
    path('auth/logout/', LogoutView.as_view()),
    path('auth/register/', RegisterView.as_view()),
    path('change-password/', ChangePasswordView.as_view()),
    path('profile/', ProfilView.as_view()),
    path('home/', HomeView.as_view()),
    path('search/', SearchView.as_view()),
    path('news/<slug:slug>/view/', NewsViewCountView.as_view(), name='news-view-count'),
    path('comment/<int:pk>/view/', CommentVeiw.as_view(), name='news-comments'),
    path('save-article/<int:pk>/view/', SavedArticleView.as_view(), name='save-article'),
    path('save-articles/', SavedArticleView.as_view()),
    path('password-reset/', PasswordResetRequestView.as_view()),
    path("password-reset/<str:uid>/<str:token>/", PasswordResetConfirmView.as_view()),
    path('ad/', AdvertisementListView.as_view())
]
