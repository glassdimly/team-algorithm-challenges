"""A tiny test harness for the Python challenges.

It prints the same compact output as the other languages:

    build_tree
      ✓ single root
      ✗ several roots
          expected ['a', 'b']
          got      ['a']
    ○ depth: not started (3 tests)

    tree-from-rows: 9 of 21 passing · 1 failing · 11 not started

Starter code raises NotImplementedError; those tests count as "not started".

    from minitest import TestRunner, load, assert_equal, assert_raises

    tree = load(__file__)          # exercise.py, or solution.py with SOLUTIONS=1
    t = TestRunner("tree-from-rows")

    with t.group("build_tree"):
        @t.test("single root")
        def _():
            assert_equal([1], [n.id for n in tree.build_tree([Row(1)])])

    t.run()
"""

import importlib.util
import os
import sys
import traceback
from collections.abc import Callable
from contextlib import contextmanager
from types import ModuleType
from typing import Any

_COLOR = sys.stdout.isatty() and "NO_COLOR" not in os.environ


def _paint(code: str) -> Callable[[str], str]:
    return lambda s: f"\x1b[{code}m{s}\x1b[0m" if _COLOR else s


green, red, yellow, dim, bold = _paint("32"), _paint("31"), _paint("33"), _paint("2"), _paint("1")


def load(test_file: str) -> ModuleType:
    """Import the code under test that sits next to a test file: exercise.py by
    default, solution.py when SOLUTIONS is set (`npm run solutions`)."""
    folder = os.path.dirname(os.path.abspath(test_file))
    if folder not in sys.path:
        sys.path.insert(0, folder)  # so exercise.py can import its sibling modules
    name = "solution" if os.environ.get("SOLUTIONS") else "exercise"
    spec = importlib.util.spec_from_file_location(name, os.path.join(folder, f"{name}.py"))
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class AssertionFailed(Exception):
    def __init__(self, lines: list[str]):
        super().__init__("\n".join(lines))
        self.lines = lines


def show(value: Any) -> str:
    s = repr(value)
    return s if len(s) <= 160 else s[:157] + "..."


def assert_equal(expected: Any, actual: Any) -> None:
    if expected != actual:
        raise AssertionFailed([f"expected {green(show(expected))}", f"got      {red(show(actual))}"])


def assert_true(actual: Any) -> None:
    assert_equal(True, actual)


def assert_false(actual: Any) -> None:
    assert_equal(False, actual)


def assert_raises(exc_type: type[BaseException], code: Callable[[], Any]) -> None:
    """Passes when code raises exc_type (or a subclass of it)."""
    try:
        code()
    except NotImplementedError:
        raise  # starter code: "not started", not a failure
    except exc_type:
        return
    except Exception as e:
        raise AssertionFailed([f"expected {exc_type.__name__}, but it raised {type(e).__name__}: {e}"]) from e
    raise AssertionFailed([f"expected it to raise {exc_type.__name__}, but it returned normally"])


def _where_it_raised(e: BaseException) -> str | None:
    """The deepest stack frame in the code under test (not the tests or this harness)."""
    frames = traceback.extract_tb(e.__traceback__)
    for frame in reversed(frames):
        path = frame.filename.replace("\\", "/")
        i = path.rfind("/challenges/")
        if i < 0 or path.endswith("_test.py"):
            continue  # the standard library, this harness, or the tests themselves
        return f"{path[i + 1 :]}:{frame.lineno}"
    return None


class TestRunner:
    def __init__(self, challenge: str):
        self.challenge = challenge
        self._groups: list[tuple[str, list[tuple[str, Callable[[], Any]]]]] = []

    @contextmanager
    def group(self, name: str):
        self._groups.append((name, []))
        yield

    def test(self, name: str) -> Callable[[Callable[[], Any]], Callable[[], Any]]:
        def register(fn: Callable[[], Any]) -> Callable[[], Any]:
            self._groups[-1][1].append((name, fn))
            return fn

        return register

    def run(self) -> None:
        """Runs every test, prints the results, and exits (0 only if all pass)."""
        counts = {"pass": 0, "fail": 0, "todo": 0}
        for name, cases in self._groups:
            results = [self._run_case(case_name, fn) for case_name, fn in cases]
            for status, _, _ in results:
                counts[status] += 1

            if results and all(status == "todo" for status, _, _ in results):
                n = len(results)
                tests = "test" if n == 1 else "tests"
                print(f"{yellow('○')} {bold(name)}{dim(f': not started ({n} {tests})')}")
                continue
            print(bold(name))
            for status, case_name, lines in results:
                mark = {"pass": green("✓"), "fail": red("✗"), "todo": yellow("○")}[status]
                print(f"  {mark} {case_name}" + (f" {dim('(not started)')}" if status == "todo" else ""))
                for line in lines:
                    print(f"      {line}")

        total = sum(counts.values())
        passing = f"{counts['pass']} of {total} passing"
        parts = [green(passing) if counts["pass"] == total else passing]
        if counts["fail"]:
            parts.append(red(f"{counts['fail']} failing"))
        if counts["todo"]:
            parts.append(yellow(f"{counts['todo']} not started"))
        print(f"\n{bold(self.challenge)}: {dim(' · ').join(parts)}\n")
        sys.exit(0 if counts["pass"] == total else 1)

    @staticmethod
    def _run_case(name: str, fn: Callable[[], Any]) -> tuple[str, str, list[str]]:
        try:
            fn()
            return "pass", name, []
        except NotImplementedError:
            return "todo", name, []
        except AssertionFailed as a:
            return "fail", name, a.lines
        except Exception as e:  # anything the code under test raised
            first = str(e).split("\n")[0]
            lines = [f"{type(e).__name__}: {first}" if first else type(e).__name__]
            where = _where_it_raised(e)
            if where:
                lines.append(dim(f"at {where}"))
            return "fail", name, lines
