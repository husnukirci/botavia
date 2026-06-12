Pod::Spec.new do |s|
  s.name           = 'BotaviaWidget'
  s.version        = '1.0.0'
  s.summary        = 'App Group bridge for the Botavia home-screen widget'
  s.description    = 'Writes the due-today snapshot to the shared App Group and reloads WidgetKit timelines.'
  s.author         = 'Botavia'
  s.homepage       = 'https://github.com/husnukirci/botavia'
  s.license        = { type: 'MIT' }
  s.platforms      = { ios: '16.0' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
end
