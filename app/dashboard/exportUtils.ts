// Функция для конвертации массива объектов в CSV и скачивания файла
export function exportToCSV(data: any[], filename: string, headers: { key: string, label: string }[]) {
  if (!data || data.length === 0) {
    alert('Нет данных для экспорта');
    return;
  }

  // Формируем заголовки
  const headerRow = headers.map(h => `"${h.label}"`).join(';');

  // Формируем строки данных
  const dataRows = data.map(item => {
    return headers.map(h => {
      let val = item[h.key];
      
      // Обработка пустых значений
      if (val === null || val === undefined) val = '';
      
      // Если это дата, форматируем её
      if (h.key.includes('time') || h.key.includes('date')) {
        if (val) {
          try {
            val = new Date(val).toLocaleString('ru-RU');
          } catch (e) {}
        }
      }

      // Экранируем кавычки внутри строки
      val = String(val).replace(/"/g, '""');
      return `"${val}"`;
    }).join(';');
  });

  // Собираем всё вместе (BOM нужен для правильного отображения кириллицы в Excel)
  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\n');
  
  // Создаем файл и скачиваем
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}