from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from decouple import config

User = get_user_model()


class Command(BaseCommand):
    help = 'Create (or update) the seeded admin account for the MVP.'

    def add_arguments(self, parser):
        parser.add_argument('--email', default=config('ADMIN_EMAIL', default='admin@araz.local'))
        parser.add_argument('--password', default=config('ADMIN_PASSWORD', default='admin12345'))

    def handle(self, *args, **options):
        email = options['email']
        password = options['password']

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_active': True,
            },
        )
        user.role = User.Role.ADMIN
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        user.set_password(password)
        user.save()

        verb = 'Created' if created else 'Updated'
        self.stdout.write(self.style.SUCCESS(f'{verb} admin account: {email}'))
        if password == 'admin12345':
            self.stdout.write(self.style.WARNING(
                'Using the default password — set ADMIN_PASSWORD in .env for anything shared.'
            ))
