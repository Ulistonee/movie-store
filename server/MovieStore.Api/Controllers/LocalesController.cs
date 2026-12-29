using Microsoft.AspNetCore.Mvc;
using MovieStore.Api.Services;

namespace MovieStore.Api.Controllers;

[ApiController]
[Route("api/locales")]
public class LocalesController(LocaleStore store) : ControllerBase
{
    [HttpGet]
    public IActionResult GetAll() =>
        Ok(store.All.Select(l => new { l.Code, l.Name }));

    [HttpGet("{code}")]
    public IActionResult Get(string code) =>
        store.TryGet(code, out var locale) ? Ok(locale) : NotFound();
}
