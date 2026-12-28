using Microsoft.AspNetCore.Mvc;
using MovieStore.Api.Services;

namespace MovieStore.Api.Controllers;

[ApiController]
[Route("api/locales")]
public class LocalesController(LocaleStore store) : ControllerBase
{
    // GET /api/locales — краткий список для выпадающего меню
    [HttpGet]
    public IActionResult GetAll() =>
        Ok(store.All.Select(l => new { l.Code, l.Name }));

    // GET /api/locales/en-US — полные данные одной локали
    [HttpGet("{code}")]
    public IActionResult Get(string code) =>
        store.TryGet(code, out var locale) ? Ok(locale) : NotFound();
}
