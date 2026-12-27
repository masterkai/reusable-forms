import { FormControl } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
	FieldConfig,
	FieldOption,
	FormValue,
	MultiFieldValidator,
	UltimateFieldAccessibility,
	UltimateFieldErrorGroups,
	UltimateFieldValidationState,
	Validator,
} from './types';
import { datePattern, isNotEmptyValidator, timePattern } from '../validators/validators';

export function isCross(rule: Validator): rule is MultiFieldValidator {
	return 'fieldsInvolved' in rule;
}

export function normalize(f: Field, value: FormValue | null | undefined): FormValue {
	if (f.type !== 'checkbox') return typeof value === 'string' ? value : '';
	const selected = new Set(
		Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [],
	);
	const ordered = f.options.filter((o) => selected.delete(o.value)).map((o) => o.value);
	return [ ...ordered, ...selected ];
}

export function dateString(date: Date) {
	return [
		String(date.getFullYear()).padStart(4, '0'),
		String(date.getMonth() + 1).padStart(2, '0'),
		String(date.getDate()).padStart(2, '0'),
	].join('-');
}

function localDate(value: FormValue) {
	if (typeof value !== 'string' || !datePattern.test(value)) return null;
	const [ year, month, day ] = value.split('-').map(Number);
	const d = new Date(2000, 0, 1, 12);
	d.setFullYear(year, month - 1, day);
	return year > 0 && dateString(d) === value ? d : null;
}

let nextId = 0;

export class Field {
	id = 'uf-' + nextId++;
	control = new FormControl<FormValue>('', { nonNullable: true });
	subscription = new Subscription();
	errors: string[] = [];
	asyncErrors: string[] = [];
	syncErrors: string[] = [];
	serverErrors: string[] = [];
	visible = true;
	locked = false;
	required = false;
	missing: string[] = [];
	pending = false;
	badTime = false;
	focusHandler: () => boolean = () => false;
	matcher = { isErrorState: () => this.errors.length > 0 };

	constructor(
		public config: FieldConfig,
		public options: FieldOption[],
	) {
	}

	get calendarDate() {
		return localDate(this.control.value);
	}

	get active() {
		return this.visible && this.control.enabled;
	}

	get editable() {
		return this.active && !this.locked;
	}

	get disabled() {
		return this.control.disabled;
	}

	get readonly() {
		return this.locked;
	}

	get accessibility(): UltimateFieldAccessibility {
		const hintId = this.config.hint ? this.id + '-hint' : '';
		const errorMessageId = this.id + '-errors';
		const groups = this.errorGroups;
		const displayedErrorIds = [
			groups.sync.some((message) => this.errors.includes(message)) ? this.id + '-sync-errors' : '',
			groups.async.some((message) => this.errors.includes(message)) ? this.id + '-async-errors' : '',
			groups.server.some((message) => this.errors.includes(message)) ? this.id + '-server-errors' : '',
		].filter(Boolean);
		return {
			id: this.id,
			label: this.label,
			describedBy: [hintId, ...displayedErrorIds].filter(Boolean).join(' '),
			errorMessageId,
			invalid: this.errors.length > 0,
			disabled: this.disabled,
			readonly: this.readonly,
			busy: this.pending,
			required: this.required,
		};
	}

	get validation(): UltimateFieldValidationState {
		const errorGroups = this.errorGroups;
		return {
			syncErrors: [...this.syncErrors],
			asyncErrors: [...this.asyncErrors],
			errors: [...this.errors],
			pending: this.pending,
			valid: !this.syncErrors.length && !this.asyncErrors.length && !this.errors.length && !this.pending,
			invalid: this.syncErrors.length > 0 || this.asyncErrors.length > 0 || this.errors.length > 0,
			errorGroups,
		};
	}

	get errorGroups(): UltimateFieldErrorGroups {
		const sync = [...this.syncErrors];
		const async = [...this.asyncErrors];
		const server = [...this.serverErrors];
		return {
			sync,
			async,
			server,
			all: [...new Set([...sync, ...async, ...server])],
		};
	}

	get choice() {
		return [ 'radio', 'select', 'checkbox' ].includes(this.type);
	}

	get labels() {
		return this.selection
			.map((code) => this.options.find((o) => o.value === code)?.label ?? code)
			.join('、');
	}

	get name() {
		return this.config.name;
	}

	get label() {
		return this.config.displayName ?? this.name;
	}

	get type() {
		return this.config.type ?? 'text';
	}

	get selection() {
		const v = this.control.value;
		if (Array.isArray(v)) return v.filter((item): item is string => typeof item === 'string');
		return typeof v === 'string' ? [ v ] : [];
	}

	focus() {
		return this.focusHandler();
	}
}

export function validateField(f: Field, global: Validator[]): string[] {
	const value = f.control.value;
	const errors: string[] = [];
	const filled = isNotEmptyValidator.checkFn(value);
	if (f.required && !filled) errors.push('此欄位為必填');
	if (f.type === 'date' && filled && !localDate(value)) errors.push('請輸入有效日期 YYYY-MM-DD');
	if (f.type === 'time' && (f.badTime || (filled && !timePattern.test(String(value)))))
		errors.push('請輸入有效時間 HH:mm');
	if (
		f.type === 'number' &&
		filled &&
		!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$/.test(String(value))
	)
		errors.push('請輸入有效數字');
	for (const rule of [ ...global, ...(f.config.validators ?? []) ]) {
		if (!isCross(rule) && !rule.checkFn(value)) errors.push(rule.errorMessage);
	}
	return errors;
}
