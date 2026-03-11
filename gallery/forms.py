from django import forms
from .models import Asset
import os
from django.core.exceptions import ValidationError
class AssetForm(forms.ModelForm):
    class Meta:
        model = Asset
        # Указываем, какие поля дать заполнить пользователю.
        # created_at мы не включаем, так как оно заполняется само.
        fields = ['title', 'file']
        # Небольшая косметика для HTML (добавляем CSS классы)
        widgets = {
            'title': forms.TextInput(attrs={'placeholder': 'Название модели'}),
        }

    # В Django валидация отдельного поля пишется как clean_<field_name>
    def clean_file(self):
        file = self.cleaned_data['file']
        # Получаем расширение файла (превращаем имя в нижний регистр)
        ext = os.path.splitext(file.name)[1].lower()
        # Список разрешенных форматов
        valid_extensions = ['.glb', '.gltf']
        if ext not in valid_extensions:
            # Выбрасываем ошибку, которая покажется пользователю над полем
            raise ValidationError('Неподдерживаемый формат. Пожалуйста, загрузите .glb или.gltf')
        return file