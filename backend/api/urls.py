from django.urls import path
from .views import AnalyzeView, UploadView

urlpatterns = [
    path('analyze', AnalyzeView.as_view(), name='analyze'),
    path('upload', UploadView.as_view(), name='upload'),
]
