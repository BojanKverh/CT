/** @module Utilities/CValidator */
import { CObject } from "../core/CObject.js";

/** Describes the validity of text currently being edited. */
export enum CValidatorState {
    /**
    * Input cannot be accepted and is not a valid intermediate edit.
    */
    Invalid,
    /**
    * Incomplete input that may become acceptable with further typing.
    */
    Intermediate,
    /**
    * Input satisfies the validator and can be committed.
    */
    Acceptable
}

/**
 * Base class for reusable text validators.
 *
 * Implement validate(text) to classify an editor value as Invalid, Intermediate or Acceptable.
 * Intermediate means an unfinished value is allowed during editing even though it is not yet ready to
 * submit.
 *
 * Attach an instance to {@link Widgets/CLineEdit!CLineEdit | CLineEdit} or another validator-aware editor; validation does not change
 * the text or persist a field. Subclasses should distinguish temporary prefixes from unusable input and
 * leave application-level commit/error presentation to the caller.
 */
export abstract class CValidator extends CObject {
    /** Returns the validation state of the supplied text. */
    abstract validate(input: string): CValidatorState;
}
