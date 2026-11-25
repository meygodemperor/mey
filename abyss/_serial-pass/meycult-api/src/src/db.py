from supabase import create_client, Client
from src.config import settings


def get_supabase(service_role: bool = False) -> Client:
    key = settings.supabase_service_role_key if service_role else settings.supabase_anon_key
    return create_client(settings.supabase_url, key)
